"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export interface DecisionOption { value: string; label: string; variant?: "primary" | "secondary" | "ghost"; needsNote?: boolean }

/** فرم تصمیم ناظر: یک فیلد توضیح + چند دکمه. گزینه‌هایی که needsNote دارند بدون توضیح ارسال نمی‌شوند (سرور هم دوباره بررسی می‌کند). */
export function DecisionForm({ endpoint, options, redirectTo, noteLabel = "توضیح (برای رد/اصلاح الزامی)" }: { endpoint: string; options: DecisionOption[]; redirectTo?: string; noteLabel?: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const id = `note-${endpoint.replace(/\W+/g, "-")}`;

  async function send(o: DecisionOption) {
    if (o.needsNote && !note.trim()) return setMsg("برای این تصمیم، توضیح لازم است.");
    setBusy(true); setMsg(null);
    try {
      const res = await fetch(endpoint, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ decision: o.value, note }) });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) return setMsg(data.error ?? "انجام نشد.");
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch { setMsg("ارتباط با سرور برقرار نشد."); } finally { setBusy(false); }
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="sr-only">{noteLabel}</label>
      <textarea id={id} rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder={noteLabel} className="w-full rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 p-3 text-sm" />
      <div className="flex flex-wrap gap-2">
        {options.map((o) => <Button key={o.value} size="sm" variant={o.variant ?? "secondary"} disabled={busy} onClick={() => send(o)}>{o.label}</Button>)}
      </div>
      {msg && <p role="alert" className="text-xs text-danger-600">{msg}</p>}
    </div>
  );
}
