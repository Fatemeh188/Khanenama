import { toPersianDigits } from "./digits";

const THOUSANDS = "٬"; // U+066C جداکننده‌ی هزارگان
const DECIMAL = "٫"; // U+066B ممیز

/** ۱۲۳۴۵۶۷ → ۱٬۲۳۴٬۵۶۷ ؛ اعشار حداکثر `maxFraction` رقم. */
export function formatNumber(value: number | bigint, maxFraction = 2): string {
  if (typeof value === "bigint") {
    return toPersianDigits(value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, THOUSANDS));
  }
  if (!Number.isFinite(value)) return "—";
  const fixed = Number(value.toFixed(maxFraction));
  const [int = "0", frac] = String(Math.abs(fixed)).split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, THOUSANDS);
  const sign = fixed < 0 ? "−" : "";
  return toPersianDigits(`${sign}${grouped}${frac ? DECIMAL + frac : ""}`).replace(/\./g, DECIMAL);
}

/** قیمت کامل: ۸٬۵۰۰٬۰۰۰٬۰۰۰ تومان */
export function formatToman(amount: number | bigint): string {
  return `${formatNumber(amount, 0)} تومان`;
}

/**
 * قیمت کوتاه مطابق طراحی: «۱۴ میلیارد تومان»، «۲۵ میلیون تومان»، «۸۰۰ میلیون تومان».
 * با `suffix` می‌توان «/ماه» اضافه کرد.
 */
export function formatTomanShort(amount: number, suffix = ""): string {
  const abs = Math.abs(amount);
  let text: string;
  if (abs >= 1_000_000_000) text = `${formatNumber(amount / 1_000_000_000, 2)} میلیارد تومان`;
  else if (abs >= 1_000_000) text = `${formatNumber(amount / 1_000_000, 2)} میلیون تومان`;
  else if (abs >= 1_000) text = `${formatNumber(amount / 1_000, 2)} هزار تومان`;
  else text = `${formatNumber(amount, 0)} تومان`;
  return suffix ? `${text}${suffix}` : text;
}

/** ۱۴۰ → «۱۴۰ متر» */
export function formatArea(m2: number): string {
  return `${formatNumber(m2, 1)} متر`;
}

/** ۴.۸ → «۴٫۸» */
export function formatRating(r: number): string {
  return formatNumber(r, 1);
}

/** درصد با علامت: ۹ → «۹٪» */
export function formatPercent(p: number, maxFraction = 1): string {
  return `${formatNumber(p, maxFraction)}٪`;
}
