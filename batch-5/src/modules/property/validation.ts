import { parseVideoUrl } from "./video";
import { toEnglishDigits } from "../../lib/format/digits";
import { getNeighborhood, TEHRAN_BOUNDS } from "../../data/neighborhoods";
import type { Amenity, PropertyInput, PropertyKind, TransactionType } from "./types";

const KINDS: PropertyKind[] = ["apartment", "villa", "land", "commercial"];
const TRANSACTIONS: TransactionType[] = ["SALE", "RENT", "FULL_DEPOSIT"];
const AMENITIES: Amenity[] = ["parking", "elevator", "storage", "balcony"];

export type ValidationResult =
  | { ok: true; value: PropertyInput }
  | { ok: false; errors: Record<string, string> };

/** حذف نویسه‌های کنترلی و فاصله‌های اضافه (متن ساده؛ رندر React خودش escape می‌کند) */
export function cleanText(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  return v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f‎‏‪-‮]/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}

/** عدد از رشته/عدد با ارقام فارسی و جداکننده؛ خالی → null؛ نامعتبر → NaN */
export function toNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : NaN;
  if (typeof v !== "string") return NaN;
  const s = toEnglishDigits(v).replace(/\s/g, "");
  if (s === "") return null;
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

export const LIMITS = {
  title: [5, 100], description: [20, 2000], area: [10, 5000], bedrooms: [0, 10], floors: [0, 100], age: [0, 100],
  price: [50_000_000, 10_000_000_000_000], monthlyRent: [1_000_000, 2_000_000_000], deposit: [1_000_000, 1_000_000_000_000],
} as const;

export function validatePropertyInput(raw: Record<string, unknown>): ValidationResult {
  const errors: Record<string, string> = {};
  const int = (key: string, label: string, [min, max]: readonly [number, number], required = true): number | null => {
    const n = toNumber(raw[key]);
    if (n === null) { if (required) errors[key] = `${label} را وارد کنید.`; return null; }
    if (Number.isNaN(n) || !Number.isInteger(n) || n < min || n > max) { errors[key] = `${label} باید عددی صحیح بین ${min} و ${max} باشد.`; return null; }
    return n;
  };

  const title = cleanText(raw.title, LIMITS.title[1]);
  if (title.length < LIMITS.title[0]) errors.title = `عنوان باید حداقل ${LIMITS.title[0]} نویسه باشد.`;
  const description = cleanText(raw.description, LIMITS.description[1]);
  if (description.length < LIMITS.description[0]) errors.description = `توضیحات باید حداقل ${LIMITS.description[0]} نویسه باشد.`;

  const kind = KINDS.find((k) => k === raw.kind);
  if (!kind) errors.kind = "نوع ملک را انتخاب کنید.";
  const transaction = TRANSACTIONS.find((t) => t === raw.transaction);
  if (!transaction) errors.transaction = "نوع معامله را انتخاب کنید.";

  const nb = typeof raw.neighborhood === "string" ? getNeighborhood(raw.neighborhood) : undefined;
  if (!nb) errors.neighborhood = "محله را از فهرست انتخاب کنید.";

  let lat = nb?.lat ?? 0;
  let lng = nb?.lng ?? 0;
  const latIn = toNumber(raw.lat);
  const lngIn = toNumber(raw.lng);
  if (latIn !== null || lngIn !== null) {
    if (latIn === null || lngIn === null || Number.isNaN(latIn) || Number.isNaN(lngIn)
      || latIn < TEHRAN_BOUNDS.minLat || latIn > TEHRAN_BOUNDS.maxLat || lngIn < TEHRAN_BOUNDS.minLng || lngIn > TEHRAN_BOUNDS.maxLng) {
      errors.location = "موقعیت روی نقشه باید داخل محدوده‌ی تهران باشد.";
    } else { lat = latIn; lng = lngIn; }
  }

  const area = int("area", "متراژ", LIMITS.area);
  const bedrooms = int("bedrooms", "تعداد اتاق خواب", LIMITS.bedrooms);
  const age = int("age", "سن بنا", LIMITS.age);
  const floor = int("floor", "طبقه", LIMITS.floors, false);
  const totalFloors = int("totalFloors", "تعداد طبقات", LIMITS.floors, false);
  if (floor !== null && totalFloors !== null && floor > totalFloors) errors.floor = "طبقه نمی‌تواند بیشتر از تعداد طبقات باشد.";

  let price: number | null = null, deposit: number | null = null, monthlyRent: number | null = null;
  if (transaction === "SALE") price = int("price", "قیمت", LIMITS.price);
  else if (transaction === "RENT") { deposit = int("deposit", "مبلغ ودیعه", LIMITS.deposit); monthlyRent = int("monthlyRent", "اجاره‌ی ماهانه", LIMITS.monthlyRent); }
  else if (transaction === "FULL_DEPOSIT") deposit = int("deposit", "مبلغ رهن", LIMITS.deposit);

  const amenityRaw = Array.isArray(raw.amenities) ? raw.amenities : [];
  const amenities = AMENITIES.filter((a) => amenityRaw.includes(a));
  const address = cleanText(raw.address, 200) || null;
  const video = parseVideoUrl(raw.videoUrl);
  if (!video.ok) errors.videoUrl = video.error;

  if (Object.keys(errors).length || !kind || !transaction || !nb || area === null || bedrooms === null || age === null) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: { title, description, kind, transaction, city: "تهران", neighborhood: nb.name, district: nb.district, address, videoUrl: video.ok ? video.value : null, lat, lng, area, bedrooms, floor, totalFloors, age, price, deposit, monthlyRent, amenities },
  };
}
