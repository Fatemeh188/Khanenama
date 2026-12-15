import { median, percentile, trimOutliers } from "./stats";
import type { CompTier, Confidence, EvaluationResult, EvaluationSubject, PricedListing } from "./types";

export const MIN_COMPS = 3;
const TIERS: Array<{ tier: CompTier; areaTol: number }> = [
  { tier: "NEIGHBORHOOD", areaTol: 0.3 },
  { tier: "DISTRICT", areaTol: 0.3 },
  { tier: "CITY", areaTol: 0.4 },
];

const unit = (l: { value: number; area: number }) => l.value / l.area;

function confidenceFor(count: number, tier: CompTier): Confidence {
  const base: Confidence = count >= 12 ? "HIGH" : count >= 5 ? "MEDIUM" : "LOW";
  if (tier !== "CITY") return base;
  return base === "HIGH" ? "MEDIUM" : "LOW"; // مقایسه با کل شهر یک پله کم‌اعتمادتر است
}

/**
 * مقایسه‌ی آماری قیمت هر متر با آگهی‌های «مشابه» (هم‌نوع معامله و نوع ملک، متراژ نزدیک).
 * اصول: ۱) با داده‌ی کم حکم نمی‌دهد ۲) از هم‌محله شروع می‌کند و فقط در صورت کمبود گسترده‌تر می‌شود
 * ۳) داده‌ی پرت را (در نمونه‌ی کافی) حذف می‌کند ۴) نتیجه «بازه» است نه یک عدد قطعی.
 * قیمت‌های مرجع «قیمت درخواستی آگهی‌ها»ست، نه قیمت نهایی معامله.
 */
export function evaluatePrice(subject: EvaluationSubject, listings: readonly PricedListing[]): EvaluationResult {
  if (!(subject.area > 0) || !(subject.value > 0)) return { status: "insufficient", compCount: 0, reason: "متراژ و قیمت باید بزرگ‌تر از صفر باشند." };
  const pool = listings.filter((l) => l.transaction === subject.transaction && l.kind === subject.kind && l.value > 0 && l.area > 0 && l.id !== subject.excludeId);

  let chosen: { tier: CompTier; comps: PricedListing[] } | null = null;
  let best = 0;
  for (const { tier, areaTol } of TIERS) {
    const comps = pool.filter((l) =>
      Math.abs(l.area - subject.area) / subject.area <= areaTol &&
      (tier === "CITY" || (tier === "DISTRICT" ? l.district === subject.district : l.neighborhood === subject.neighborhood)));
    best = Math.max(best, comps.length);
    if (comps.length >= MIN_COMPS) { chosen = { tier, comps }; break; }
  }
  if (!chosen) {
    return { status: "insufficient", compCount: best, reason: `برای مقایسه‌ی معتبر دست‌کم ${MIN_COMPS} آگهی مشابه لازم است و فعلاً تعداد کافی ثبت نشده است.` };
  }

  const comps = trimOutliers(chosen.comps, unit);
  const units = comps.map(unit);
  const med = median(units);
  const p25 = percentile(units, 0.25);
  const p75 = percentile(units, 0.75);
  const u = unit(subject);
  const diff = ((u - med) / med) * 100;
  const verdict = u < p25 ? "BELOW" : u > p75 ? "ABOVE" : "WITHIN";

  const warnings: string[] = [];
  if (chosen.tier !== "NEIGHBORHOOD") warnings.push(chosen.tier === "DISTRICT" ? "در همین محله نمونه‌ی کافی نبود؛ با آگهی‌های هم‌منطقه مقایسه شد." : "در محله و منطقه نمونه‌ی کافی نبود؛ با کل تهران مقایسه شد و دقت کمتر است.");
  if (Math.abs(diff) > 40) warnings.push("اختلاف بسیار زیاد است؛ ورودی‌ها را بررسی کنید یا ملک ویژگی‌های خاصی دارد.");
  if (comps.length < chosen.comps.length) warnings.push("چند آگهی با قیمت پرت از محاسبه کنار گذاشته شد.");
  warnings.push("سن بنا، طبقه، امکانات و وضعیت ملک در مدل لحاظ نشده است.");

  const nearest = [...comps].sort((a, b) => Math.abs(a.area - subject.area) - Math.abs(b.area - subject.area)).slice(0, 5)
    .map((c) => ({ id: c.id, neighborhood: c.neighborhood, area: c.area, unitPrice: Math.round(unit(c)) }));

  return {
    status: "ok", unitPrice: Math.round(u), medianUnit: Math.round(med), p25Unit: Math.round(p25), p75Unit: Math.round(p75),
    fairLow: Math.round(p25 * subject.area), fairMid: Math.round(med * subject.area), fairHigh: Math.round(p75 * subject.area),
    diffPercent: Math.round(diff * 10) / 10, verdict, confidence: confidenceFor(comps.length, chosen.tier), tier: chosen.tier, compCount: comps.length, nearest, warnings,
  };
}
