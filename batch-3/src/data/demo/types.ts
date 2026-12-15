/**
 * ⚠️ داده‌ی نمایشی (Demo)
 * تا فاز ۴ (دیتابیس واقعی) تمام آگهی‌ها و مشاوران از این فایل‌ها می‌آیند.
 * هر صفحه‌ای که این داده را نشان می‌دهد باید برچسب «داده‌ی نمایشی» داشته باشد. هیچ‌کدام واقعی نیستند.
 */
export type TransactionType = "SALE" | "RENT" | "FULL_DEPOSIT";
export type PropertyKind = "apartment" | "villa" | "land" | "commercial";
export type Amenity = "parking" | "elevator" | "storage" | "balcony";

export interface DemoProperty {
  id: string;
  title: string;
  kind: PropertyKind;
  transaction: TransactionType;
  city: string;
  neighborhood: string;
  /** منطقه‌ی شهرداری تهران */
  district: number;
  area: number;
  bedrooms: number;
  floor: number | null;
  totalFloors: number | null;
  /** سن بنا (سال) */
  age: number;
  /** فروش: قیمت کل (تومان) */
  price?: number;
  /** رهن کامل یا ودیعه‌ی اجاره (تومان) */
  deposit?: number;
  /** اجاره‌ی ماهانه (تومان) */
  monthlyRent?: number;
  amenities: Amenity[];
  images: string[];
  featured: boolean;
  rating: number;
  reviewCount: number;
  agentId: string;
  description: string;
  /** ترتیب انتشار — بزرگ‌تر = جدیدتر */
  publishedOrder: number;
  /** true = آگهی واقعی از دیتابیس (نه نمایشی). نبودن/false یعنی داده‌ی نمایشی. */
  live?: boolean;
  /** مختصات عمومی (تقریبی در آگهی واقعی) — برای نقشه */
  lat?: number;
  lng?: number;
}

export interface DemoAgent {
  id: string;
  name: string;
  agency: string;
  photo: string;
  rating: number;
  reviewCount: number;
  experienceYears: number;
  activeListings: number;
  neighborhoods: string[];
  services: Array<"sale" | "rent" | "invest">;
  bio: string;
  verified: boolean;
  topOfMonth?: boolean;
}

export const TRANSACTION_LABEL: Record<TransactionType, string> = {
  SALE: "فروش",
  RENT: "اجاره",
  FULL_DEPOSIT: "رهن کامل",
};

export const KIND_LABEL: Record<PropertyKind, string> = {
  apartment: "آپارتمان",
  villa: "خانه و ویلا",
  land: "زمین و کلنگی",
  commercial: "مغازه و تجاری",
};

export const AMENITY_LABEL: Record<Amenity, string> = {
  parking: "پارکینگ",
  elevator: "آسانسور",
  storage: "انباری",
  balcony: "بالکن",
};
