"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

async function post(url: string, body: unknown): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(url, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    return { ok: res.ok, error: data?.error };
  } catch { return { ok: false, error: "خطای شبکه." }; }
}

export function AskQuestion({ propertyId, signedIn, loginHref }: { propertyId: string; signedIn: boolean; loginHref: string }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  if (!signedIn) return <Link href={loginHref} className="text-sm font-semibold underline">برای پرسیدن وارد شوید</Link>;
  async function go() {
    setBusy(true); setErr(""); setMsg("");
    const r = await post(`/api/properties/${propertyId}/questions`, { text });
    if (r.ok) { setText(""); setMsg("پرسش ثبت شد و پس از تأیید ناظر نمایش داده می‌شود."); } else setErr(r.error ?? "ثبت نشد.");
    setBusy(false);
  }
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="qa-text" className="text-sm font-semibold">پرسش شما</label>
      <textarea id="qa-text" value={text} onChange={(e) => setText(e.target.value)} maxLength={300} rows={3} className="rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 p-3 text-sm" placeholder="مثلاً: آیا پارکینگ اختصاصی دارد؟ (شماره‌ی تماس ننویسید)" />
      {err && <p role="alert" className="text-xs text-red-700">{err}</p>}
      {msg && <p role="status" className="text-xs text-ink-800">{msg}</p>}
      <Button onClick={go} disabled={busy || text.trim().length < 8} className="w-fit">{busy ? "در حال ثبت…" : "ثبت پرسش"}</Button>
    </div>
  );
}

export function AnswerForm({ questionId, initial = "" }: { questionId: string; initial?: string }) {
  const router = useRouter();
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    setBusy(true); setErr("");
    const r = await post(`/api/questions/${questionId}/answer`, { text });
    if (r.ok) router.refresh(); else setErr(r.error ?? "ثبت نشد.");
    setBusy(false);
  }
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={`ans-${questionId}`} className="sr-only">پاسخ شما</label>
      <textarea id={`ans-${questionId}`} value={text} onChange={(e) => setText(e.target.value)} maxLength={600} rows={2} className="rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 p-3 text-sm" placeholder="پاسخ عمومی شما (بدون شماره‌ی تماس)" />
      {err && <p role="alert" className="text-xs text-red-700">{err}</p>}
      <Button size="sm" onClick={go} disabled={busy || !text.trim()} className="w-fit">{initial ? "ویرایش پاسخ" : "ارسال پاسخ"}</Button>
    </div>
  );
}
