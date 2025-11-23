import { GoogleGenAI, Type, Schema } from "@google/genai";
import { CustomerContext, Vehicle, Protection, Recommendation } from "../types";
import { logToTerminal } from "../utils/logger";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODELS = ["gemini-2.5-flash"];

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
- Treat any 'priceRange' present in the user context as total budget for the entire rental period (not per day).
- When comparing prices, use EUR numeric values only (no currency symbols).
- If the user mentioned another currency (for example USD or $), convert it to EUR using 1 USD = 0.92 EUR (approx.) before comparing; round to the nearest integer.

Behavior note: Penalize vehicles whose total price (daily price × duration) exceeds the provided 'priceRange' total budget. Use the converted/parsed numeric value for any comparisons — do not assume other currencies.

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
Extract car booking details from users request: "${text}"

Return JSON. Omit unknown fields.
- tripType: "Business" (work/meeting), "Leisure" (vacation/fun), "Family Trip" (kids), "Moving" (boxes).
- passengers: Integer count (e.g. "me and wife" -> 2).
- duration: Days integer (e.g. "weekend" -> 3, "week" -> 7).
- luggage: "Light" (backpack), "Normal" (suitcase), "Heavy/Sports" (skis/surfboard/moving).
- priceRange: Total budget for entire rental EUR integer (e.g. "under 300 total" -> 300).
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
