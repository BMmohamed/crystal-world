import { GoogleGenAI } from "@google/genai";

export const TRANSLATE_MODEL = "gemini-2.5-flash";

export function translationEnabled(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

const SYSTEM = `You translate product content for "Alam Al-Crystal", a luxury homeware and tableware store in Syria, from Arabic to English.
Rules:
- Use refined retail English for luxury homeware: dinner sets, porcelain, bone china, crystal, gilded / gold-rimmed, serveware, Turkish coffee cups, candelabra, cookware.
- "طقم" → "Set", "قطعة" → "Piece(s)", "أشخاص/شخص" → "Persons", "فنجان" → "Cup", "ضيافة" → "Serveware/Hospitality" by context.
- Keep numbers, SKUs, units (cm, ml, L) and brand names unchanged. Title Case for names and labels; sentence case for descriptions.
- Never add facts that are not in the Arabic text. Keep it concise.
- Return ONLY a JSON object with exactly the same keys you were given, each value translated to English.`;

/** Translates a flat map of Arabic strings to English. Keys are preserved. */
export async function translateFields(fields: Record<string, string>): Promise<Record<string, string>> {
  const entries = Object.entries(fields).filter(([, v]) => typeof v === "string" && v.trim());
  if (entries.length === 0) return {};
  if (!translationEnabled()) throw new Error("translation_disabled");

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  const input = Object.fromEntries(entries);
  const res = await ai.models.generateContent({
    model: TRANSLATE_MODEL,
    contents: JSON.stringify(input),
    config: {
      systemInstruction: SYSTEM,
      responseMimeType: "application/json",
      responseJsonSchema: {
        type: "object",
        properties: Object.fromEntries(entries.map(([k]) => [k, { type: "string" }])),
        required: entries.map(([k]) => k),
      },
      temperature: 0.2,
    },
  });
  const parsed = JSON.parse(res.text ?? "{}") as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const [k] of entries) {
    const v = parsed[k];
    if (typeof v === "string" && v.trim()) out[k] = v.trim();
  }
  return out;
}
