import { GoogleGenAI, Type, Schema } from "@google/genai";
import { CustomerContext, Vehicle, Protection, Recommendation } from "../types";
import { logToTerminal } from "../utils/logger";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODELS = [
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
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
- reasoning: A short explanation. If the user provided "additionalNotes" (e.g. roadtrip), highlight specific vehicle features that match those needs. If "priceRange" is set, penalize vehicles that exceed it.
- score: A number between 0 and 100.

Example:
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
Analyze the following user text and extract structured booking information.
User Text: "${text}"

Map to these fields if possible. Be smart about synonyms and context:

1. tripType: One of ["Business", "Leisure", "Family Trip", "Moving"]
   - "work", "meeting", "conference" -> "Business"
   - "holiday", "vacation", "roadtrip", "fun" -> "Leisure"
   - "kids", "parents", "family" -> "Family Trip"
   - "furniture", "boxes", "relocating" -> "Moving"

2. passengers: Number (1-5)
   - Extract the number of people mentioned (e.g. "me and my wife" -> 2).

3. duration: Number (1-30)
   - Extract days (e.g. "a week" -> 7, "weekend" -> 3).

4. luggage: One of ["Light", "Normal", "Heavy/Sports"]
   - "backpack", "carry-on" -> "Light"
   - "suitcase", "bag" -> "Normal"
   - "skis", "surfboard", "golf", "lots of bags", "moving boxes" -> "Heavy/Sports"

5. priceRange: Number (Max price per day in EUR)
   - Extract explicit budget limits (e.g. "under 100" -> 100).

Return a JSON object with ONLY the fields you found. Do not guess if not mentioned.
Example: {"passengers": 4, "tripType": "Family Trip", "priceRange": 30}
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
      const result = await generateWithFallback({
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
