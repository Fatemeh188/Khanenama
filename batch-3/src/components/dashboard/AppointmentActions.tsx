"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

async function post(url: string, body?: unknown) {
  const res = await fetch(url, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
  return { ok: res.ok && !!data.ok, error: data.error };
}

export function AppointmentActions({ id, canRespond, canCancel }: { id: string; canRespond: boolean; canCancel: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  async function run(url: string, body?: unknown) {
    setBusy(true); setMsg(null);
    const r = await post(url, body).catch(() => ({ ok: false, error: "ارتباط با سرور برقرار نشد." }));
    setBusy(false);
    if (!r.ok) return setMsg(r.error ?? "انجام نشد.");
    router.refresh();
  }

  if (!canRespond && !canCancel) return null;
  return (
    <div className="flex flex-col gap-2">
      {canRespond && (
        <>
          <label className="sr-only" htmlFor={`note-${id}`}>پیام برای درخواست‌دهنده (اختیاری)</label>
          <input id={`note-${id}`} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="پیام به درخواست‌دهنده (اختیاری)"
            className="h-10 w-full rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 px-3 text-sm" />
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {canRespond && <Button size="sm" disabled={busy} onClick={() => run(`/api/appointments/${id}/respond`, { decision: "confirm", note })}>تأیید</Button>}
        {canRespond && <Button size="sm" variant="secondary" disabled={busy} onClick={() => run(`/api/appointments/${id}/respond`, { decision: "decline", note })}>رد</Button>}
        {canCancel && <Button size="sm" variant="ghost" disabled={busy} onClick={() => { if (window.confirm("این بازدید لغو شود؟")) void run(`/api/appointments/${id}/cancel`); }}>لغو بازدید</Button>}
      </div>
      {msg && <p role="alert" className="text-xs text-danger-600">{msg}</p>}
    </div>
  );
}
