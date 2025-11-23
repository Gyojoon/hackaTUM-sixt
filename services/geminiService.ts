import { GoogleGenAI, Type, Schema } from "@google/genai";
import { CustomerContext, Vehicle, Protection, Recommendation } from "../types";
import { logToTerminal } from "../utils/logger";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODELS = [
  "gemini-2.5-flash",
];

async function generateWithFallback(params: any) {
  let lastError;
  for (const model of MODELS) {
    try {
      logToTerminal(`Gemini: Trying model ${model}...`);
      return await ai.models.generateContent({ ...params, model });
    } catch (e) {
      logToTerminal(`Gemini: ${model} failed, trying next...`);
      lastError = e;
    }
  }
  throw lastError;
}

// --- JSON CLEANUP HELPER ---
function safeParseJSON<T>(text: string, fallback: T): T {
  try {
    const cleaned = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();
    return JSON.parse(cleaned) as T;
  } catch (e) {
    console.error("JSON Parse Error from Gemini:", e);
    return fallback;
  }
}

export const geminiService = {
  // ------------------------------------------------------------
  // VEHICLES
  // ------------------------------------------------------------
  async recommendVehicles(
    context: CustomerContext,
    vehicles: Vehicle[]
  ): Promise<Recommendation<Vehicle>[]> {
    if (!process.env.API_KEY) {
      return vehicles.map((v) => ({
        item: v,
        reasoning: "Recommended based on availability",
        score: 50,
      }));
    }

    const prompt = `
User Context: ${JSON.stringify(context)}
Available Vehicles: ${JSON.stringify(
      vehicles.map((v) => ({
        id: v.id,
        name: v.name,
        category: v.category,
        features: v.features,
        price: v.pricing.displayPrice.amount,
      }))
    )}

Task: Rank all vehicles (0–100). Provide a JSON array where each object has:
- vehicleId: The exact "id" from the Available Vehicles list.
- reasoning: A short explanation. If the user provided "additionalNotes" (e.g. roadtrip), highlight specific vehicle features that match those needs.
- score: A number between 0 and 100.

Important for price handling:
- Treat any 'priceRange' present in the user context as EUR per day.
- When comparing prices, use EUR numeric values only (no currency symbols).
- If the user mentioned another currency (for example USD or $), convert it to EUR using 1 USD = 0.92 EUR (approx.) before comparing; round to the nearest integer.

Behavior note: Penalize vehicles whose daily price in EUR exceeds the provided 'priceRange'. Use the converted/parsed numeric value for any comparisons — do not assume other currencies.

Example output (JSON only):
[
  { "vehicleId": "uuid-1", "reasoning": "Great for your roadtrip because it has cruise control and spacious seating.", "score": 85 }
]
`;

    const schema: Schema = {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          vehicleId: { type: Type.STRING },
          reasoning: { type: Type.STRING },
          score: { type: Type.INTEGER },
        },
        required: ["vehicleId", "reasoning", "score"],
      },
    };

    try {
      logToTerminal("Gemini: Recommending vehicles...", { context });

      const result = await generateWithFallback({
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: schema,
        },
      });

      const parsed = safeParseJSON<
        { vehicleId: string; reasoning: string; score: number }[]
      >(result.text || "[]", []);

      logToTerminal("Gemini: Vehicle recommendations received", parsed);

      return parsed
        .map((p) => {
          const v = vehicles.find((veh) => veh.id === p.vehicleId);
          return v ? { item: v, reasoning: p.reasoning, score: p.score } : null;
        })
        .filter((r): r is Recommendation<Vehicle> => r !== null)
        .sort((a, b) => b.score - a.score);
    } catch (error) {
      logToTerminal("Gemini Error (Vehicles)", error);
      return vehicles.map((v) => ({
        item: v,
        reasoning: "AI unavailable",
        score: 50,
      }));
    }
  },

  // ------------------------------------------------------------
  // PROTECTIONS
  // ------------------------------------------------------------
  async recommendProtections(
    context: CustomerContext,
    protections: Protection[]
  ): Promise<Recommendation<Protection>[]> {
    if (!process.env.API_KEY) {
      return protections.map((p) => ({
        item: p,
        reasoning: "Standard option",
        score: 50,
      }));
    }

    const prompt = `
User Context: ${JSON.stringify(context)}

Protection Packages:
${JSON.stringify(protections)}

TASK:
Score ALL protection packages (0–100).
Do NOT filter. Do NOT omit "I don't need protection".
If the user provided "additionalNotes", consider them for the reasoning (e.g. if "roadtrip", emphasize roadside assistance or lower deductible).

Return ONLY JSON array where each object has:
- protectionId: The exact "id" from the Protection Packages list.
- reasoning: A short explanation.
- score: A number between 0 and 100.
`;

    const schema: Schema = {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          protectionId: { type: Type.STRING },
          reasoning: { type: Type.STRING },
          score: { type: Type.INTEGER },
        },
        required: ["protectionId", "reasoning", "score"],
      },
    };

    try {
      logToTerminal("Gemini: Recommending protections...", { context });

      const result = await generateWithFallback({
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: schema,
        },
      });

      const parsed = safeParseJSON<
        { protectionId: string; reasoning: string; score: number }[]
      >(result.text || "[]", []);

      logToTerminal("Gemini: Protection recommendations received", parsed);

      // Build map for lookup
      const scoreMap = new Map(parsed.map((p) => [p.protectionId, p]));

      // Return ALL protections with scores
      return protections
        .map((p) => {
          const ai = scoreMap.get(p.id);
          return {
            item: p,
            reasoning: ai?.reasoning ?? "Alternative option",
            score: ai?.score ?? 0,
          };
        })
        .sort((a, b) => b.score - a.score);
    } catch (e) {
      logToTerminal("Gemini Error (Protections)", e);
      return protections.map((p) => ({
        item: p,
        reasoning: "Available",
        score: 50,
      }));
    }
  },

  // ------------------------------------------------------------
  // CHAT
  // ------------------------------------------------------------
  async chat(
    history: { role: string; content: string }[],
    currentContext: any
  ): Promise<string> {
    if (!process.env.API_KEY) {
      return "I'm currently offline (No API Key), but I'm here to help!";
    }

    const systemInstruction = `You are a SIXT digital agent. Current checkout state: ${JSON.stringify(
      currentContext
    )}. Answer concisely.`;

    try {
      logToTerminal("Gemini: Chat request", { history: history.slice(-2) });

      const result = await generateWithFallback({
        contents: history.map((h) => ({
          role: h.role,
          parts: [{ text: h.content }],
        })),
        config: { systemInstruction },
      });

      const response = result.text || "I didn't catch that.";
      logToTerminal("Gemini: Chat response", { response });
      return response;
    } catch (e) {
      logToTerminal("Gemini Error (Chat)", e);
      return "Sorry, I'm having trouble connecting right now.";
    }
  },

  // ------------------------------------------------------------
  // AUDIO TRANSCRIPTION
  // ------------------------------------------------------------
  async transcribeAudio(
    base64Audio: string,
    mimeType: string
  ): Promise<string> {
    if (!process.env.API_KEY) {
      return "";
    }

    try {
      logToTerminal("Gemini: Transcribing audio...");

      const result = await generateWithFallback({
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  mimeType: mimeType,
                  data: base64Audio,
                },
              },
              {
                text: "Generate a transcript of the speech. Do not add any other text.",
              },
            ],
          },
        ],
      });

      const text = result.text || "";
      logToTerminal("Gemini: Transcription result", text);
      return text;
    } catch (e) {
      logToTerminal("Gemini Error (Transcription)", e);
      return "";
    }
  },

  // ------------------------------------------------------------
  // CONTEXT EXTRACTION
  // ------------------------------------------------------------
  async extractContextFromText(
    text: string
  ): Promise<Partial<CustomerContext>> {
    if (!process.env.API_KEY || !text.trim()) {
      return {};
    }

    const prompt = `
You are an information-extraction assistant for car-rental bookings.

Given a user's message, extract only the booking details that are explicitly stated or can be unambiguously inferred from the text. 
If a field is not mentioned clearly, OMIT it. Do NOT guess.

User message:
"${text}"

Extract these fields:

1) tripType: one of
   - "Business"
   - "Leisure"
   - "Family Trip"
   - "Moving"
   Pick the best match from the user's intent.
   Examples:
   - meetings, work, conference, client visit → "Business"
   - vacation, sightseeing, weekend getaway → "Leisure"
   - kids, family visit, relatives traveling together → "Family Trip"
   -/relocation, transporting furniture/boxes → "Moving"

2) passengers: integer 1–5
   Total number of people traveling.
   If phrased like "me and 3 others" → 4.
   If only "we" with no number → omit.

3) duration: integer 1–30 (days)
   Convert common phrases:
   - "one week" / "a week" → 7
   - "weekend" → 2 (only if clearly a single weekend)
   - "X nights" → X days
   If duration is vague ("a few days") → omit.

4) luggage: one of
   - "Light" (backpacks / small bags only)
   - "Normal" (standard suitcases)
   - "Heavy/Sports" (many suitcases, bulky items, sports gear, skis, bikes, moving boxes)
   Only set if luggage level is stated or clearly implied.

5) priceRange: number (EUR per day)
   Extract a maximum daily budget if provided.
   Examples:
   - "not more than 30 euros" → 30
   - "under €50/day" → 50
   If only "cheap" or "affordable" with no number → omit.

Output format:
Return a SINGLE valid JSON object containing ONLY the fields you extracted.
No extra keys, no explanations, no markdown.

Example output:
{"passengers": 4, "tripType": "Family Trip", "priceRange": 30, "luggage": "Normal"}
`;

    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        tripType: {
          type: Type.STRING,
          enum: ["Business", "Leisure", "Family Trip", "Moving"],
        },
        passengers: { type: Type.INTEGER },
        duration: { type: Type.INTEGER },
        luggage: {
          type: Type.STRING,
          enum: ["Light", "Normal", "Heavy/Sports"],
        },
        priceRange: { type: Type.INTEGER },
      },
    };

    try {
      logToTerminal("Gemini: Extracting context from text...", text);
      const result = await ai.models.generateContent({
        model: "gemini-2.5-pro",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: schema,
        },
      });

      const parsed = safeParseJSON<Partial<CustomerContext>>(
        result.text || "{}",
        {}
      );
      logToTerminal("Gemini: Extracted context", parsed);
      return parsed;
    } catch (e) {
      logToTerminal("Gemini Error (Extraction)", e);
      return {};
    }
  },
};
