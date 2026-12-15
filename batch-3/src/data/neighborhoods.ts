/** محله‌های پشتیبانی‌شده (تهران) با منطقه‌ی شهرداری و مرکز تقریبی. مختصات تقریبی و برای پیش‌فرض نقشه‌اند. */
export interface NeighborhoodInfo { name: string; district: number; lat: number; lng: number }

export const NEIGHBORHOOD_INFO: NeighborhoodInfo[] = [
  { name: "سعادت‌آباد", district: 2, lat: 35.787, lng: 51.370 },
  { name: "نیاوران", district: 1, lat: 35.810, lng: 51.470 },
  { name: "جردن", district: 3, lat: 35.775, lng: 51.415 },
  { name: "زعفرانیه", district: 1, lat: 35.800, lng: 51.405 },
  { name: "قیطریه", district: 1, lat: 35.795, lng: 51.445 },
  { name: "ونک", district: 3, lat: 35.757, lng: 51.410 },
  { name: "شهرک غرب", district: 2, lat: 35.760, lng: 51.370 },
  { name: "پاسداران", district: 3, lat: 35.785, lng: 51.470 },
  { name: "جنت‌آباد", district: 5, lat: 35.730, lng: 51.310 },
  { name: "تجریش", district: 1, lat: 35.805, lng: 51.435 },
];

export const NEIGHBORHOOD_NAMES = NEIGHBORHOOD_INFO.map((n) => n.name);
export const getNeighborhood = (name: string) => NEIGHBORHOOD_INFO.find((n) => n.name === name);

/** محدوده‌ی مجاز مختصات (تهران بزرگ) برای رد مقادیر پرت یا مخرب */
export const TEHRAN_BOUNDS = { minLat: 35.4, maxLat: 36.0, minLng: 50.9, maxLng: 51.9 } as const;
