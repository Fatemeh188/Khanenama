/** آمار توصیفی خالص. ورودی خالی ⇒ NaN (فراخوان باید پیش‌تر تعداد را بررسی کند). */
export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return NaN;
  const s = [...values].sort((a, b) => a - b);
  const idx = (s.length - 1) * Math.min(Math.max(p, 0), 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return (s[lo] as number) + ((s[hi] as number) - (s[lo] as number)) * (idx - lo);
}

export const median = (values: readonly number[]) => percentile(values, 0.5);

/** حذف داده‌های پرت با قاعده‌ی IQR (فقط وقتی دست‌کم ۸ داده داریم؛ در نمونه‌ی کوچک حذف خطرناک است) */
export function trimOutliers<T>(items: readonly T[], value: (t: T) => number, minCount = 8): T[] {
  if (items.length < minCount) return [...items];
  const v = items.map(value);
  const q1 = percentile(v, 0.25);
  const q3 = percentile(v, 0.75);
  const iqr = q3 - q1;
  const lo = q1 - 1.5 * iqr;
  const hi = q3 + 1.5 * iqr;
  return items.filter((t) => value(t) >= lo && value(t) <= hi);
}
