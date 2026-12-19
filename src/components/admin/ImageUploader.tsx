"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, LoaderCircle, X } from "lucide-react";
import { compressImage, formatBytes } from "@/lib/image-compress";
import { supabaseBrowser, supabaseEnabledInBrowser } from "@/lib/supabase-browser";
import { cn } from "@/lib/utils";

const BUCKET = "store-media";

/** Compresses in the browser (WebP, or JPEG where WebP encoding is unsupported), then uploads (Supabase Storage, or /api/admin/upload in demo mode). */
export async function uploadImage(file: File, folder: string): Promise<{ url: string; before: number; after: number }> {
  const c = await compressImage(file, { maxWidth: 1200, quality: 0.82 });
  if (supabaseEnabledInBrowser) {
    const path = `${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${c.extension}`;
    const sb = supabaseBrowser();
    const { error } = await sb.storage.from(BUCKET).upload(path, c.file, { contentType: c.type, cacheControl: "31536000", upsert: false });
    if (error) throw new Error(error.message);
    return { url: sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl, before: c.originalBytes, after: c.compressedBytes };
  }
  const form = new FormData();
  form.append("file", c.file);
  form.append("folder", folder);
  const res = await fetch("/api/admin/upload", { method: "POST", body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error ?? "upload_failed");
  return { url: data.url, before: c.originalBytes, after: c.compressedBytes };
}

export function ImageUploader({
  value,
  onChange,
  folder,
  multiple = true,
  max = 8,
  aspect = "aspect-square",
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  folder: string;
  multiple?: boolean;
  max?: number;
  aspect?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const list = Array.from(files).slice(0, multiple ? Math.max(0, max - value.length) : 1);
    setBusy(list.length);
    let urls = multiple ? [...value] : [];
    for (const f of list) {
      try {
        const r = await uploadImage(f, folder);
        urls = multiple ? [...urls, r.url] : [r.url];
        onChange(urls);
        setLog((l) => [`${f.name}: ${formatBytes(r.before)} → ${formatBytes(r.after)} WebP (−${Math.max(0, Math.round((1 - r.after / r.before) * 100))}%)`, ...l].slice(0, 6));
      } catch (e) {
        setError(`${f.name}: ${e instanceof Error ? e.message : "failed"}`);
      } finally {
        setBusy((n) => n - 1);
      }
    }
    if (input.current) input.current.value = "";
  }

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div>
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
        {value.map((url, i) => (
          <div key={url} className={cn("group relative overflow-hidden rounded-xl border border-line bg-soft", aspect)}>
            <Image src={url} alt="" fill sizes="160px" className="object-cover" />
            {i === 0 && multiple && <span className="absolute top-1.5 start-1.5 rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold text-white">الرئيسية</span>}
            <div className="absolute inset-x-1 bottom-1 flex justify-between opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
              {multiple ? (
                <span className="flex gap-1">
                  <button type="button" aria-label="تحريك للأمام" onClick={() => move(i, -1)} className="grid size-7 place-items-center rounded-full bg-white/90 shadow">
                    <ArrowRight className="size-3.5 ltr:rotate-180" />
                  </button>
                  <button type="button" aria-label="تحريك للخلف" onClick={() => move(i, 1)} className="grid size-7 place-items-center rounded-full bg-white/90 shadow">
                    <ArrowLeft className="size-3.5 ltr:rotate-180" />
                  </button>
                </span>
              ) : (
                <span />
              )}
              <button type="button" aria-label="حذف الصورة" onClick={() => onChange(value.filter((_, j) => j !== i))} className="grid size-7 place-items-center rounded-full bg-white/90 text-red-700 shadow">
                <X className="size-3.5" />
              </button>
            </div>
          </div>
        ))}
        {(multiple ? value.length < max : true) && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy > 0}
            className={cn("flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-line text-xs font-semibold text-muted hover:border-gold hover:text-ink", aspect)}
          >
            {busy > 0 ? <LoaderCircle className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
            {busy > 0 ? `جارٍ الضغط والرفع (${busy})` : multiple ? "إضافة صور" : value.length ? "استبدال" : "رفع صورة"}
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" multiple={multiple} className="hidden" onChange={(e) => onFiles(e.target.files)} />
      {log.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-[11px] text-muted tabular-nums" dir="ltr">
          {log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      )}
      {error && <p className="mt-2 text-xs font-semibold text-red-700">{error}</p>}
    </div>
  );
}
