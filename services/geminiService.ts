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
        price: v.price,
        pricingDisplay: v.pricing?.displayPrice?.amount,
        seats: v.seats,
        bags: v.bags,
        transmission: v.transmission,
        isNewCar: v.isNewCar,
        isExcitingDiscount: v.isExcitingDiscount,
      }))
    )}

Task: For each vehicle, evaluate a set of explicit factors (0–100) and provide a short reasoning.
The factors to evaluate are:
- passengerFit: How well the vehicle fits the passenger count (0–100).
- luggageFit: Suitability for luggage needs (0–100).
- budgetFit: How well the vehicle matches the user's budget focus (0–100).
- comfortFit: Comfort / brand / features suitability (0–100).
  - featureMatch: Match between vehicle features and any 'additionalNotes' (e.g., "roadtrip", "skiing") (0–100).

Return ONLY a JSON array where each object includes:
- vehicleId: exact id from Available Vehicles
- reasoning: short explanation using the factor names when relevant
- score: final aggregated score (0–100)
- componentScores: an object with the factor scores (passengerFit, luggageFit, budgetFit, comfortFit, featureMatch, totalScore)

Notes for the model:
- Ensure 'totalScore' is consistent with 'score' (both 0–100). 'totalScore' should reflect a weighted combination of the component scores (you may weight passengerFit and luggageFit higher for families/luggage-heavy trips, and budgetFit higher when 'budgetFocus' is true).
- If 'additionalNotes' exists, emphasize featureMatch in the reasoning.
- Keep reasoning concise (1-2 sentences) and factual.

Example:
[
  {
    "vehicleId": "uuid-1",
    "reasoning": "Good for your roadtrip: roomy interior and cruise control.",
    "score": 85,
    "componentScores": {
      "passengerFit": 90,
      "luggageFit": 85,
      "budgetFit": 60,
      "comfortFit": 80,
      "featureMatch": 95,
      "totalScore": 85
    }
  }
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
          componentScores: {
            type: Type.OBJECT,
            properties: {
              passengerFit: { type: Type.INTEGER },
              luggageFit: { type: Type.INTEGER },
              budgetFit: { type: Type.INTEGER },
              comfortFit: { type: Type.INTEGER },
              featureMatch: { type: Type.INTEGER },
              totalScore: { type: Type.INTEGER },
            },
            required: [
              "passengerFit",
              "luggageFit",
              "budgetFit",
              "comfortFit",
              "featureMatch",
              "totalScore",
            ],
          },
        },
        required: ["vehicleId", "reasoning", "score", "componentScores"],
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
        {
          vehicleId: string;
          reasoning: string;
          score: number;
          componentScores: Record<string, number>;
        }[]
      >(result.text || "[]", []);

      logToTerminal("Gemini: Vehicle recommendations received", parsed);

      return parsed
        .map((p) => {
          const v = vehicles.find((veh) => veh.id === p.vehicleId);
          return v
            ? ({
                item: v,
                reasoning: p.reasoning,
                score: p.score,
                breakdown: p.componentScores,
              } as Recommendation<Vehicle>)
            : null;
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
  // CONTEXT EXTRACTION
  // ------------------------------------------------------------
  async extractContextFromText(
    text: string
  ): Promise<Partial<CustomerContext>> {
    if (!process.env.API_KEY) return {};

    const prompt = `
User freeform notes: ${JSON.stringify(text)}

Task: Extract a JSON object with any of the following optional fields if present: tripType (string), passengers (integer), luggage (string: 'Light'|'Normal'|'Heavy/Sports'), drivingComfort (string), budgetFocus (boolean), duration (integer), additionalNotes (string).

Return ONLY a JSON object. Example: { "tripType": "Family Trip", "passengers": 4, "luggage": "Heavy/Sports", "budgetFocus": true }
`;

    const schema: Schema = {
      type: Type.OBJECT,
      properties: {
        tripType: { type: Type.STRING },
        passengers: { type: Type.INTEGER },
        luggage: { type: Type.STRING },
        drivingComfort: { type: Type.STRING },
        budgetFocus: { type: Type.BOOLEAN },
        duration: { type: Type.INTEGER },
        additionalNotes: { type: Type.STRING },
      },
    };

    try {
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

      return parsed;
    } catch (e) {
      logToTerminal("Gemini Error (ExtractContext)", e);
      return {};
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

Map to these fields if possible:
- tripType: One of ["Business", "Leisure", "Family Trip", "Moving"]
- passengers: Number (1-9)
- duration: Number (1-30)
- luggage: One of ["Light", "Normal", "Heavy/Sports"]
- priceRange: Number (Max price per day in EUR)

Return a JSON object with ONLY the fields you found. Do not guess if not mentioned.
Example: {"passengers": 6, "tripType": "Family Trip", "priceRange": 150}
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
