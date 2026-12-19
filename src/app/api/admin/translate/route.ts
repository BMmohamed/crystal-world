import { NextResponse } from "next/server";
import { z } from "zod";
import { adminRoute, bad, readBody } from "@/lib/admin-route";
import { translateFields, translationEnabled } from "@/lib/translate";

const input = z.object({ fields: z.record(z.string().max(60), z.string().max(4000)).refine((f) => Object.keys(f).length <= 80) });

/** POST { fields: { key: arabicText } } → { translations: { key: englishText } } */
export const POST = adminRoute(async (request) => {
  if (!translationEnabled()) return NextResponse.json({ error: "translation_disabled" }, { status: 503 });
  const parsed = input.safeParse(await readBody(request));
  if (!parsed.success) return bad(parsed.error.issues);
  try {
    return NextResponse.json({ translations: await translateFields(parsed.data.fields) });
  } catch (err) {
    console.error("[translate]", err);
    return NextResponse.json({ error: "translation_failed" }, { status: 502 });
  }
});

export const GET = adminRoute(async () => NextResponse.json({ enabled: translationEnabled() }));
