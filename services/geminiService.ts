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

// Helper to safely parse JSON from AI response text
function safeParseJSON<T>(text: string, fallback: T): T {
  try {
    // Clean markdown code blocks if present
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

      Task: Rank the available vehicles based on the user context. Return a JSON array.
      For each vehicle, provide a 'reasoning' string explaining why it fits (or doesn't) in 1 sentence, and a 'score' (0-100).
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

      // Map back to full vehicle objects
      return parsed
        .map((p) => {
          const v = vehicles.find((veh) => veh.id === p.vehicleId);
          return v ? { item: v, reasoning: p.reasoning, score: p.score } : null;
        })
        .filter((r): r is Recommendation<Vehicle> => r !== null)
        .sort((a, b) => b.score - a.score);
    } catch (error) {
      logToTerminal("Gemini Error (Vehicles)", error);
      console.error("Gemini Error", error);
      return vehicles.map((v) => ({
        item: v,
        reasoning: "AI Unavailable",
        score: 50,
      }));
    }
  },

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
      Options: ${JSON.stringify(protections)}
      
      Recommend protection package. Risk averse users should get higher protection. Budget users lower.
      Return JSON with protectionId, reasoning, score.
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

      return parsed
        .map((p) => {
          const item = protections.find((i) => i.id === p.protectionId);
          return item ? { item, reasoning: p.reasoning, score: p.score } : null;
        })
        .filter((r): r is Recommendation<Protection> => r !== null)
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
      Rank relevance of addons. Skiing -> Ski Rack. Baby -> Baby Seat.
      Return JSON: addonId, reasoning, score.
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
      return [];
    }
  },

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
