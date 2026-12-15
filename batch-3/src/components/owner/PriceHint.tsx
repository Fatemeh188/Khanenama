"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { formatTomanShort, formatNumber } from "@/lib/format/number";
import type { HintResponse } from "@/modules/pricing/hint";

const VERDICT: Record<string, string> = { BELOW: "قیمت واردشده پایین‌تر از محدوده‌ی معمول است", WITHIN: "قیمت واردشده در محدوده‌ی معمول است", ABOVE: "قیمت واردشده بالاتر از محدوده‌ی معمول است" };
const CONF: Record<string, string> = { LOW: "اطمینان کم", MEDIUM: "اطمینان متوسط", HIGH: "اطمینان خوب" };

/** پیشنهاد قیمت بر اساس آگهی‌های مشابه سایت. فقط راهنماست؛ چیزی ذخیره یا تغییر نمی‌کند. */
export function PriceHint({ values }: { values: Record<string, unknown> }) {
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<HintResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function ask() {
    setBusy(true); setErr(null); setHint(null);
    try {
      const res = await fetch("/api/price-hint", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const data = (await res.json()) as { ok: boolean; hint?: HintResponse; error?: string };
      if (!res.ok || !data.ok || !data.hint) setErr(data.error ?? "انجام نشد.");
      else setHint(data.hint);
    } catch { setErr("ارتباط با سرور برقرار نشد."); } finally { setBusy(false); }
  }

  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-sand-300/70 bg-cream-100 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-extrabold">پیشنهاد قیمت</p>
        <Button type="button" size="sm" variant="secondary" onClick={ask} disabled={busy}>{busy ? "در حال بررسی…" : "مقایسه با آگهی‌های مشابه"}</Button>
      </div>
      <p className="text-xs leading-6 text-ink-700/80">ابتدا نوع معامله، محله، متراژ، اتاق و سن بنا را پر کنید. قیمت اختیاری است.</p>
      {err && <p role="alert" className="text-sm text-danger-600">{err}</p>}
      {hint?.status === "invalid" && <ul role="alert" className="list-disc ps-5 text-sm text-danger-600">{Object.values(hint.errors).map((m) => <li key={m}>{m}</li>)}</ul>}
      {hint?.status === "insufficient" && <p role="status" className="text-sm">{hint.reason}</p>}
      {hint?.status === "ok" && (
        <div role="status" className="flex flex-col gap-1 text-sm leading-7">
          <p>بازه‌ی معمول برای ملک مشابه: <b>{formatTomanShort(hint.fairLow)}</b> تا <b>{formatTomanShort(hint.fairHigh)}</b> (میانه: {formatTomanShort(hint.fairMid)})</p>
          {hint.verdict && <p>{VERDICT[hint.verdict]}{typeof hint.diffPercent === "number" && ` (${hint.diffPercent > 0 ? "+" : ""}${formatNumber(hint.diffPercent, 1)}٪ نسبت به میانه)`}.</p>}
          <p className="text-xs text-ink-700/80">{CONF[hint.confidence]} · بر پایه‌ی {formatNumber(hint.compCount, 0)} آگهی مشابه. {hint.warnings.join(" ")}</p>
        </div>
      )}
    </div>
  );
}
