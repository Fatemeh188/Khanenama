"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { toEnglishDigits, toPersianDigits } from "@/lib/format/digits";

type Step = "phone" | "code";

async function post(url: string, body: unknown) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; retryAfterSec?: number; resendAfterSec?: number; devCode?: string };
  return { ok: res.ok && data.ok !== false, data };
}

/** ورود دو مرحله‌ای با OTP. `next` از سرور اعتبارسنجی‌شده (safeRedirectPath) می‌رسد. */
export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [devCode, setDevCode] = useState<string | null>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  useEffect(() => { if (step === "code") codeRef.current?.focus(); }, [step]);

  async function requestCode(e?: React.FormEvent) {
    e?.preventDefault();
    if (busy) return;
    setBusy(true); setError(null);
    const { ok, data } = await post("/api/auth/otp/request", { phone });
    setBusy(false);
    if (ok) { setStep("code"); setCode(""); setWait(data.resendAfterSec ?? 60); setDevCode(data.devCode ?? null); return; }
    if (data.retryAfterSec && data.retryAfterSec <= 120) { setStep("code"); setWait(data.retryAfterSec); }
    setError(data.error ?? "خطایی رخ داد.");
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError(null);
    const { ok, data } = await post("/api/auth/otp/verify", { phone, code: toEnglishDigits(code) });
    if (ok) { router.replace(next); router.refresh(); return; }
    setBusy(false);
    setError(data.error ?? "خطایی رخ داد.");
  }

  return (
    <div className="flex flex-col gap-5">
      {step === "phone" ? (
        <form onSubmit={requestCode} className="flex flex-col gap-4" noValidate>
          <Field label="شماره موبایل" htmlFor="phone" hint="کد یک‌بارمصرف به این شماره پیامک می‌شود." error={error ?? undefined}>
            <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" className="text-start" placeholder="۰۹۱۲۳۴۵۶۷۸۹"
              value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={!!error} required />
          </Field>
          <Button type="submit" size="lg" disabled={busy || phone.trim().length < 10}>{busy ? "در حال ارسال…" : "ارسال کد تأیید"}</Button>
        </form>
      ) : (
        <form onSubmit={verify} className="flex flex-col gap-4" noValidate>
          <p className="text-sm text-ink-800/80">کد ۶ رقمی ارسال‌شده به <bdi className="font-bold">{toPersianDigits(phone)}</bdi> را وارد کنید.</p>
          {devCode && (
            <p role="note" className="rounded-[var(--radius-control)] border border-gold-500/40 bg-gold-500/10 px-3 py-2 text-sm">
              حالت نمایشی: پیامک واقعی ارسال نمی‌شود. کد شما: <bdi className="font-extrabold tracking-widest">{toPersianDigits(devCode)}</bdi>
            </p>
          )}
          <Field label="کد تأیید" htmlFor="code" error={error ?? undefined}>
            <Input id="code" ref={codeRef} name="code" inputMode="numeric" autoComplete="one-time-code" dir="ltr" maxLength={12}
              className="text-center text-lg tracking-[0.5em]" placeholder="------" value={code} onChange={(e) => setCode(e.target.value)} aria-invalid={!!error} required />
          </Field>
          <Button type="submit" size="lg" disabled={busy || toEnglishDigits(code).trim().length !== 6}>{busy ? "در حال بررسی…" : "ورود"}</Button>
          <div className="flex items-center justify-between text-sm">
            <button type="button" onClick={() => { setStep("phone"); setError(null); setDevCode(null); }} className="text-ink-700 underline">ویرایش شماره</button>
            <button type="button" onClick={() => requestCode()} disabled={wait > 0 || busy} className="text-ink-700 underline disabled:text-ink-500 disabled:no-underline">
              {wait > 0 ? `ارسال دوباره (${toPersianDigits(wait)} ثانیه)` : "ارسال دوباره‌ی کد"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
