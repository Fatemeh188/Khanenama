"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";

export interface SlotDay { label: string; slots: Array<{ iso: string; label: string }> }

/** رزرو زمان بازدید. فهرست زمان‌ها از سرور می‌آید؛ اعتبارسنجی نهایی (ساعت کاری، تداخل، سقف) همیشه سروری است. */
export function BookVisit({ propertyId, days, signedIn, loginHref }: { propertyId: string; days: SlotDay[]; signedIn: boolean; loginHref: string }) {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(0);
  const [slot, setSlot] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!signedIn) {
    return <Link href={loginHref} className="inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-brown-700 px-7 text-base font-semibold text-on-brand hover:bg-brown-800"><Icon name="calendar" size={18} />رزرو زمان بازدید</Link>;
  }
  if (msg?.ok) return <p role="status" className="rounded-[var(--radius-control)] bg-sand-300/50 p-3 text-sm leading-7">{msg.text} <Link href="/dashboard/appointments" className="font-bold underline">مشاهده‌ی درخواست‌ها</Link></p>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!slot) return setMsg({ ok: false, text: "یک زمان انتخاب کنید." });
    setBusy(true); setMsg(null);
    try {
      const res = await fetch("/api/appointments", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ propertyId, startsAt: slot, note }) });
      const data = (await res.json()) as { ok: boolean; error?: string };
      setMsg(res.ok && data.ok ? { ok: true, text: "درخواست ثبت شد. پس از تأیید مالک به شما اطلاع داده می‌شود." } : { ok: false, text: data.error ?? "ثبت انجام نشد." });
    } catch { setMsg({ ok: false, text: "ارتباط با سرور برقرار نشد." }); } finally { setBusy(false); }
  }

  if (!open) return <Button size="lg" onClick={() => setOpen(true)}><Icon name="calendar" size={18} />رزرو زمان بازدید</Button>;
  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <Field label="روز" htmlFor="bv-day">
        <Select id="bv-day" value={day} onChange={(e) => { setDay(Number(e.target.value)); setSlot(""); }}>{days.map((d, i) => <option key={d.label} value={i}>{d.label}</option>)}</Select>
      </Field>
      <Field label="ساعت" htmlFor="bv-slot">
        <Select id="bv-slot" value={slot} onChange={(e) => setSlot(e.target.value)}>
          <option value="">انتخاب کنید…</option>
          {days[day]?.slots.map((s) => <option key={s.iso} value={s.iso}>{s.label}</option>)}
        </Select>
      </Field>
      <Field label="پیام برای مالک (اختیاری)" htmlFor="bv-note">
        <textarea id="bv-note" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className="w-full rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 p-3 text-sm" />
      </Field>
      {msg && !msg.ok && <p role="alert" className="text-sm text-danger-600">{msg.text}</p>}
      <Button type="submit" disabled={busy}>{busy ? "در حال ثبت…" : "ثبت درخواست بازدید"}</Button>
      <p className="text-xs text-ink-500">شماره‌ی شما فقط پس از تأیید مالک برای او نمایش داده می‌شود.</p>
    </form>
  );
}
