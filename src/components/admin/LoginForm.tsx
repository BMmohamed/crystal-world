"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Lock } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { Button, Field, inputCls } from "./ui";

export function LoginForm({ disabled, reason }: { disabled: boolean; reason: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(reason === "forbidden" ? "هذا الحساب ليس مسؤولاً." : null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const sb = supabaseBrowser();
    const { error: err } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      setBusy(false);
      return setError("البريد أو كلمة المرور غير صحيحة.");
    }
    const { data: isAdmin } = await sb.rpc("is_admin");
    if (!isAdmin) {
      await sb.auth.signOut();
      setBusy(false);
      return setError("هذا الحساب ليس مسؤولاً. أضفه إلى جدول admin_users.");
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-ivory p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl border border-line border-t-2 border-t-gold bg-surface p-6">
        <div className="text-center">
          <span className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-ink text-gold"><Lock className="size-5" /></span>
          <h1 className="text-xl font-extrabold">دخول لوحة التحكم</h1>
          <p className="text-sm text-muted">عالم الكريستال</p>
        </div>
        {disabled ? (
          <p className="rounded-xl bg-soft p-3 text-sm text-muted">لوحة التحكم معطلة: لم تُضبط مفاتيح Supabase على الخادم.</p>
        ) : (
          <>
            <Field label="البريد الإلكتروني">
              <input className={inputCls} dir="ltr" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label="كلمة المرور">
              <input className={inputCls} dir="ltr" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            {error && <p className="text-sm font-semibold text-red-700" role="alert">{error}</p>}
            <Button type="submit" disabled={busy} className="h-11 w-full">
              {busy && <LoaderCircle className="size-4 animate-spin" />}
              دخول
            </Button>
          </>
        )}
      </form>
    </main>
  );
}
