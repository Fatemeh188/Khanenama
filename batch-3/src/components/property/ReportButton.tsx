"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Field";
import { REPORT_REASONS, REPORT_REASON_LABEL, type ReportReason } from "@/modules/report/types";

export function ReportButton({ propertyId, signedIn, loginHref }: { propertyId: string; signedIn: boolean; loginHref: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | "">("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!signedIn) return <Link href={loginHref} className="text-sm text-ink-500 underline">گزارش تخلف (نیازمند ورود)</Link>;
  if (msg?.ok) return <p role="status" className="text-sm">{msg.text}</p>;
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="text-sm text-ink-500 underline">گزارش تخلف یا اطلاعات نادرست</button>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) return setMsg({ ok: false, text: "دلیل را انتخاب کنید." });
    setBusy(true); setMsg(null);
    try {
      const res = await fetch("/api/reports", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ propertyId, reason, text }) });
      const data = (await res.json()) as { ok: boolean; error?: string };
      setMsg(res.ok && data.ok ? { ok: true, text: "گزارش شما ثبت شد و توسط ناظر بررسی می‌شود." } : { ok: false, text: data.error ?? "ثبت نشد." });
    } catch { setMsg({ ok: false, text: "ارتباط با سرور برقرار نشد." }); } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 rounded-[var(--radius-control)] border border-sand-300 p-3" noValidate>
      <Field label="دلیل گزارش" htmlFor="rp-reason">
        <Select id="rp-reason" value={reason} onChange={(e) => setReason(e.target.value as ReportReason)}>
          <option value="">انتخاب کنید…</option>
          {REPORT_REASONS.map((r) => <option key={r} value={r}>{REPORT_REASON_LABEL[r]}</option>)}
        </Select>
      </Field>
      <label htmlFor="rp-text" className="sr-only">توضیح</label>
      <textarea id="rp-text" rows={2} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="توضیح (برای «سایر» الزامی)" className="w-full rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 p-3 text-sm" />
      {msg && !msg.ok && <p role="alert" className="text-xs text-danger-600">{msg.text}</p>}
      <div className="flex gap-2"><Button type="submit" size="sm" disabled={busy}>ارسال گزارش</Button><Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>انصراف</Button></div>
    </form>
  );
}
