"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function ReviewForm({ agentId }: { agentId: string }) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    setBusy(true); setErr("");
    try {
      const res = await fetch(`/api/agents/${agentId}/reviews`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating, text }) });
      if (res.ok) router.refresh(); else setErr(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "ثبت نشد.");
    } catch { setErr("خطای شبکه."); }
    setBusy(false);
  }
  return (
    <div className="flex flex-col gap-3">
      <fieldset className="flex flex-wrap items-center gap-3">
        <legend className="mb-1 text-sm font-semibold">امتیاز شما</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="flex items-center gap-1 text-sm"><input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} />{n}</label>
        ))}
      </fieldset>
      <label htmlFor="review-text" className="text-sm font-semibold">تجربه‌ی شما (اختیاری)</label>
      <textarea id="review-text" value={text} onChange={(e) => setText(e.target.value)} maxLength={600} rows={3} className="rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 p-3 text-sm" />
      {err && <p role="alert" className="text-xs text-red-700">{err}</p>}
      <Button onClick={go} disabled={busy || rating === 0} className="w-fit">{busy ? "در حال ثبت…" : "ثبت نظر"}</Button>
    </div>
  );
}
