/**
 * ⚠️ داده‌ی نمایشی بازار — اعداد ساختگی‌اند و فقط برای نمایش طراحی هستند، نه آمار واقعی بازار.
 * در فاز ۶ با PriceSnapshot واقعی دیتابیس جایگزین می‌شوند.
 */
import { JALALI_MONTHS, toJalali } from "@/lib/date/jalali";
import { toPersianDigits } from "@/lib/format/digits";

export type MarketRange = "6m" | "1y" | "3y" | "5y";
export const RANGE_LABEL: Record<MarketRange, string> = { "6m": "۶ ماه گذشته", "1y": "۱ سال گذشته", "3y": "۳ سال گذشته", "5y": "۵ سال گذشته" };
export const RANGE_MONTHS: Record<MarketRange, number> = { "6m": 6, "1y": 12, "3y": 36, "5y": 60 };

export interface SeriesPoint { label: string; value: number }

/** میانگین قیمت هر متر مربع (تومان) در ماه جاری — مقدار نمایشی */
export const DEMO_CURRENT_PRICE_PER_M2 = 120_000_000;
const MONTHLY_GROWTH = 0.0165; // ≈ ۲۲٪ در سال (نمایشی)

/** سری ماهانه‌ی نمایشی که به ماه جلالیِ `now` ختم می‌شود (قطعی، بدون تصادف). */
export function demoPriceSeries(range: MarketRange, now: Date = new Date()): SeriesPoint[] {
  const n = RANGE_MONTHS[range];
  const end = toJalali(now);
  const out: SeriesPoint[] = [];
  for (let i = n - 1; i >= 0; i--) {
    let m = end.month - i;
    let y = end.year;
    while (m < 1) { m += 12; y -= 1; }
    const wobble = Math.sin((n - i) * 1.3) * 0.012; // نوسان ملایم
    const value = DEMO_CURRENT_PRICE_PER_M2 / Math.pow(1 + MONTHLY_GROWTH, i) * (1 + wobble * (i === 0 ? 0 : 1));
    out.push({ label: n > 12 ? `${JALALI_MONTHS[m - 1]} ${toPersianDigits(y)}` : (JALALI_MONTHS[m - 1] as string), value: Math.round(value / 100_000) * 100_000 });
  }
  return out;
}

export function demoYearGrowthPercent(): number {
  return Math.round((Math.pow(1 + MONTHLY_GROWTH, 12) - 1) * 100);
}

export interface DistrictBar { label: string; lastYear: number; thisYear: number }
export const DEMO_REGION_BARS: DistrictBar[] = [
  { label: "شمال", lastYear: 100_000_000, thisYear: 140_000_000 },
  { label: "مرکز", lastYear: 105_000_000, thisYear: 108_000_000 },
  { label: "شرق", lastYear: 95_000_000, thisYear: 112_000_000 },
  { label: "غرب", lastYear: 92_000_000, thisYear: 125_000_000 },
  { label: "جنوب", lastYear: 70_000_000, thisYear: 78_000_000 },
];

export interface HotNeighborhood { name: string; avgPrice: number }
export const DEMO_HOT_NEIGHBORHOODS: HotNeighborhood[] = [
  { name: "سعادت‌آباد", avgPrice: 13_500_000_000 },
  { name: "تجریش", avgPrice: 12_800_000_000 },
  { name: "زعفرانیه", avgPrice: 15_000_000_000 },
];
