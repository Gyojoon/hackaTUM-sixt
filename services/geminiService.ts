import { GoogleGenAI, Type, Schema } from "@google/genai";
import {
  CustomerContext,
  Vehicle,
  Protection,
  Addon,
  Recommendation,
} from "../types";
import { logToTerminal } from "../utils/logger";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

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

    const model = "gemini-2.5-flash";
    const prompt = `
User Context: ${JSON.stringify(context)}
Available Vehicles: ${JSON.stringify(
      vehicles.map((v) => ({
        id: v.id,
        name: v.name,
        category: v.category,
        features: v.features,
      }))
    )}

Task: Rank all vehicles (0–100). Provide JSON list:
{
  "vehicleId": "...",
  "reasoning": "...",
  "score": number
}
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
      },
    };

    try {
      logToTerminal("Gemini: Recommending vehicles...", { context });

      const result = await ai.models.generateContent({
        model,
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

    const model = "gemini-2.5-flash";
    const prompt = `
User Context: ${JSON.stringify(context)}

Protection Packages:
${JSON.stringify(protections)}

TASK:
Score ALL protection packages (0–100).
Do NOT filter. Do NOT omit "I don't need protection".

Return ONLY JSON array:
{
  "protectionId": "...",
  "reasoning": "...",
  "score": number
}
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
      },
    };

    try {
      logToTerminal("Gemini: Recommending protections...", { context });

      const result = await ai.models.generateContent({
        model,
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
  // ADDONS
  // ------------------------------------------------------------
  async recommendAddons(
    context: CustomerContext,
    addons: Addon[]
  ): Promise<Recommendation<Addon>[]> {
    if (!process.env.API_KEY) {
      return addons.map((a) => ({
        item: a,
        reasoning: "Available extra",
        score: 50,
      }));
    }

    const model = "gemini-2.5-flash";
    const prompt = `
Context: ${JSON.stringify(context)}
Addons: ${JSON.stringify(addons)}

Task:
Score ALL addons (0–100). Return JSON:
{
  "addonId": "...",
  "reasoning": "...",
  "score": number
}
`;

    const schema: Schema = {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          addonId: { type: Type.STRING },
          reasoning: { type: Type.STRING },
          score: { type: Type.INTEGER },
        },
      },
    };

    try {
      logToTerminal("Gemini: Recommending addons...", { context });

      const result = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: schema,
        },
      });

      const parsed = safeParseJSON<
        { addonId: string; reasoning: string; score: number }[]
      >(result.text || "[]", []);

      logToTerminal("Gemini: Addon recommendations received", parsed);

      return parsed
        .map((p) => {
          const item = addons.find((i) => i.id === p.addonId);
          return item ? { item, reasoning: p.reasoning, score: p.score } : null;
        })
        .filter((r): r is Recommendation<Addon> => r !== null)
        .sort((a, b) => b.score - a.score);
    } catch (e) {
      logToTerminal("Gemini Error (Addons)", e);
      return addons.map((a) => ({
        item: a,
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

    const model = "gemini-2.5-flash";
    const systemInstruction = `You are a SIXT digital agent. Current checkout state: ${JSON.stringify(
      currentContext
    )}. Answer concisely.`;

    try {
      logToTerminal("Gemini: Chat request", { history: history.slice(-2) });

      const result = await ai.models.generateContent({
        model,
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
};
