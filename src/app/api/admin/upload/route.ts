import { NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { adminRoute } from "@/lib/admin-route";

const EXTENSIONS: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg" };

/**
 * Demo-mode upload only (no Supabase): stores the already-compressed WebP/JPEG in
 * public/uploads. With Supabase configured, the browser uploads straight to the
 * `store-media` bucket and this route refuses.
 */
export const POST = adminRoute(async (request, _ctx, session) => {
  if (session.mode !== "demo") return NextResponse.json({ error: "use_storage_bucket" }, { status: 400 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || !EXTENSIONS[file.type] || file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: "invalid_file" }, { status: 400 });
  }
  const folder = String(form.get("folder") ?? "misc").replace(/[^a-z0-9-]/gi, "") || "misc";
  const name = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${EXTENSIONS[file.type]}`;
  const dir = path.join(process.cwd(), "public", "uploads", folder);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return NextResponse.json({ url: `/uploads/${folder}/${name}` });
});
