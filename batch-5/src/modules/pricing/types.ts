import type { PropertyKind, TransactionType } from "../../data/demo/types";

/** رکورد کمینه‌ی آگهی برای محاسبات قیمت (مستقل از UI و دیتابیس) */
export interface PricedListing {
  id: string;
  transaction: TransactionType;
  kind: PropertyKind;
  neighborhood: string;
  district: number;
  area: number;
  bedrooms: number;
  age: number;
  /** فروش: قیمت کل · اجاره: اجاره‌ی ماهانه · رهن کامل: مبلغ رهن (تومان) */
  value: number;
  /** نامعلوم برای داده‌ی نمایشی */
  publishedAt: Date | null;
}

export interface EvaluationSubject {
  transaction: TransactionType;
  kind: PropertyKind;
  neighborhood: string;
  district: number;
  area: number;
  bedrooms: number;
  age: number;
  /** قیمت/اجاره/رهن آگهی (تومان) */
  value: number;
  /** اگر ملک یکی از آگهی‌های سایت است، از مقایسه کنار گذاشته می‌شود */
  excludeId?: string;
}

export type Verdict = "BELOW" | "WITHIN" | "ABOVE";
export type Confidence = "LOW" | "MEDIUM" | "HIGH";
export type CompTier = "NEIGHBORHOOD" | "DISTRICT" | "CITY";

export const VERDICT_LABEL: Record<Verdict, string> = { BELOW: "قیمت پایین‌تر از محدوده‌ی معمول است", WITHIN: "قیمت در محدوده‌ی معمول است", ABOVE: "قیمت بالاتر از محدوده‌ی معمول است" };
export const CONFIDENCE_LABEL: Record<Confidence, string> = { LOW: "اطمینان کم", MEDIUM: "اطمینان متوسط", HIGH: "اطمینان خوب" };
export const TIER_LABEL: Record<CompTier, string> = { NEIGHBORHOOD: "هم‌محله", DISTRICT: "هم‌منطقه", CITY: "کل تهران" };

export interface EvaluationOk {
  status: "ok";
  unitPrice: number;
  medianUnit: number;
  p25Unit: number;
  p75Unit: number;
  /** برآورد بازه‌ی معمول برای متراژ ملک */
  fairLow: number;
  fairMid: number;
  fairHigh: number;
  /** درصد اختلاف قیمت هر متر با میانه (مثبت = گران‌تر) */
  diffPercent: number;
  verdict: Verdict;
  confidence: Confidence;
  tier: CompTier;
  compCount: number;
  /** نزدیک‌ترین نمونه‌ها (از نظر متراژ) */
  nearest: Array<{ id: string; neighborhood: string; area: number; unitPrice: number }>;
  warnings: string[];
}
export interface EvaluationInsufficient { status: "insufficient"; compCount: number; reason: string }
export type EvaluationResult = EvaluationOk | EvaluationInsufficient;
