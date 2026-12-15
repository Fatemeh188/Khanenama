import { LIMITS, toNumber } from "../property/validation";
import { parseEvaluationInput } from "./input";
import { evaluatePrice } from "./evaluate";
import type { EvaluationResult, EvaluationSubject, PricedListing, Verdict, Confidence, CompTier } from "./types";

export type HintResponse =
  | { status: "ok"; fairLow: number; fairMid: number; fairHigh: number; confidence: Confidence; tier: CompTier; compCount: number; warnings: string[]; verdict?: Verdict; diffPercent?: number }
  | { status: "insufficient"; reason: string; compCount: number }
  | { status: "invalid"; errors: Record<string, string> };

/**
 * پیشنهاد قیمت هنگام ثبت آگهی. ورودی: مقادیر خام فرم آگهی (قیمت‌ها به تومان).
 * اگر مالک هنوز قیمت وارد نکرده باشد، فقط «بازه‌ی معمول» برمی‌گردد و حکمی درباره‌ی قیمت داده نمی‌شود.
 */
export function buildHint(raw: Record<string, unknown>, listings: readonly PricedListing[]): HintResponse {
  const tx = raw.transaction;
  const key = tx === "SALE" ? "price" : tx === "RENT" ? "monthlyRent" : tx === "FULL_DEPOSIT" ? "deposit" : null;
  const entered = key ? toNumber(raw[key]) : null;
  const hasValue = typeof entered === "number" && Number.isFinite(entered) && entered > 0;
  const range = key === "price" ? LIMITS.price : key === "monthlyRent" ? LIMITS.monthlyRent : LIMITS.deposit;
  // بدون قیمت: مقدار جایگزین فقط برای عبور از اعتبارسنجی است و در خروجی استفاده نمی‌شود
  const millions = hasValue ? (entered as number) / 1_000_000 : range[0] / 1_000_000;
  const parsed = parseEvaluationInput({ kind: raw.kind, transaction: tx, neighborhood: raw.neighborhood, area: raw.area, bedrooms: raw.bedrooms, age: raw.age, value: millions });
  if (!parsed.ok) {
    const errors = { ...parsed.errors };
    if (errors.value && !hasValue) delete errors.value;
    return { status: "invalid", errors: errors.value || Object.keys(errors).length ? errors : { value: "مبلغ نامعتبر است." } };
  }
  const result: EvaluationResult = evaluatePrice(parsed.value as EvaluationSubject, listings);
  if (result.status === "insufficient") return { status: "insufficient", reason: result.reason, compCount: result.compCount };
  const base = { status: "ok" as const, fairLow: result.fairLow, fairMid: result.fairMid, fairHigh: result.fairHigh, confidence: result.confidence, tier: result.tier, compCount: result.compCount };
  if (!hasValue) return { ...base, warnings: result.warnings.filter((w) => !w.startsWith("اختلاف بسیار")) };
  return { ...base, warnings: result.warnings, verdict: result.verdict, diffPercent: result.diffPercent };
}
