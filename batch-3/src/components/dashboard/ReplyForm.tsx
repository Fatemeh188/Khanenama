"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function ReplyForm({ conversationId }: { conversationId: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function send() {
    setBusy(true); setErr("");
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: text }) });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (res.ok) { setText(""); router.refresh(); } else setErr(data?.error ?? "ارسال نشد.");
    } catch { setErr("خطای شبکه."); }
    setBusy(false);
  }
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="reply" className="sr-only">پاسخ</label>
      <textarea id="reply" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={3} className="rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 p-3 text-sm" placeholder="پیام خود را بنویسید…" />
      {err && <p role="alert" className="text-xs text-red-700">{err}</p>}
      <Button onClick={send} disabled={busy || text.trim().length === 0}>{busy ? "در حال ارسال…" : "ارسال"}</Button>
    </div>
  );
}
