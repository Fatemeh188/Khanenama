"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

export function MessageOwner({ propertyId, signedIn, loginHref }: { propertyId: string; signedIn: boolean; loginHref: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  if (!signedIn) return <Link href={loginHref} className="text-center text-sm font-semibold underline">برای ارسال پیام به مالک وارد شوید</Link>;
  if (!open) return <Button variant="secondary" onClick={() => setOpen(true)}>ارسال پیام به مالک</Button>;
  async function send() {
    setBusy(true); setErr("");
    try {
      const res = await fetch("/api/conversations", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ propertyId, body: text }) });
      const data = (await res.json().catch(() => null)) as { error?: string; id?: string } | null;
      if (res.ok && data?.id) router.push(`/dashboard/messages/${data.id}`);
      else setErr(data?.error ?? "ارسال نشد.");
    } catch { setErr("خطای شبکه."); }
    setBusy(false);
  }
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="msg-body" className="text-sm font-semibold">پیام شما</label>
      <textarea id="msg-body" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={4} className="rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 p-3 text-sm" placeholder="سؤال خود درباره‌ی ملک را بنویسید. شماره‌ی تماس خود را در پیام نگذارید." />
      {err && <p role="alert" className="text-xs text-red-700">{err}</p>}
      <Button onClick={send} disabled={busy || text.trim().length === 0}>{busy ? "در حال ارسال…" : "ارسال"}</Button>
    </div>
  );
}
