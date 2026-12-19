import { NextResponse } from "next/server";
import { adminGetSettings, adminUpdateSettings } from "@/lib/admin-data";
import { settingsInput } from "@/lib/admin-schema";
import { adminRoute, bad, readBody } from "@/lib/admin-route";
import { revalidateCatalog } from "@/lib/revalidate";

export const GET = adminRoute(async () => NextResponse.json({ settings: await adminGetSettings() }));

export const PATCH = adminRoute(async (request) => {
  const parsed = settingsInput.safeParse(((await readBody(request)) as { settings?: unknown } | null)?.settings);
  if (!parsed.success) return bad(parsed.error.issues);
  const settings = await adminUpdateSettings(parsed.data);
  revalidateCatalog();
  return NextResponse.json({ settings });
});
