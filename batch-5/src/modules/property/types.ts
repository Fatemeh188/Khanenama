import type { Amenity, PropertyKind, TransactionType } from "../../data/demo/types";

export type { Amenity, PropertyKind, TransactionType };
export type PropertyStatus = "DRAFT" | "SUBMITTED" | "NEEDS_INFO" | "REJECTED" | "PUBLISHED" | "EXPIRED";

export const STATUS_LABEL: Record<PropertyStatus, string> = {
  DRAFT: "پیش‌نویس",
  SUBMITTED: "در انتظار بررسی ناظر",
  NEEDS_INFO: "نیازمند اصلاح",
  REJECTED: "رد شده",
  PUBLISHED: "منتشر شده",
  EXPIRED: "منقضی",
};

export interface PropertyImage {
  id: string;
  propertyId: string;
  storageKey: string;
  url: string;
  sortOrder: number;
  mime: string;
  size: number;
}

/** ورودی اعتبارسنجی‌شده‌ی آگهی (قیمت‌ها به تومان) */
export interface PropertyInput {
  title: string;
  description: string;
  kind: PropertyKind;
  transaction: TransactionType;
  city: string;
  neighborhood: string;
  district: number;
  /** آدرس دقیق — خصوصی */
  address: string | null;
  /** لینک ویدیوی معرفی (آپارات/یوتیوب/ویمئو؛ فقط پیوند، بدون embed) */
  videoUrl: string | null;
  /** مختصات دقیق — خصوصی */
  lat: number;
  lng: number;
  area: number;
  bedrooms: number;
  floor: number | null;
  totalFloors: number | null;
  age: number;
  price: number | null;
  deposit: number | null;
  monthlyRent: number | null;
  amenities: Amenity[];
}

export interface Property extends PropertyInput {
  id: string;
  ownerId: string;
  /** مختصات تقریبی عمومی (جابه‌جایی ثابت ~۲۰۰ متر) */
  approxLat: number;
  approxLng: number;
  status: PropertyStatus;
  moderationNote: string | null;
  images: PropertyImage[];
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
}

export type NewProperty = Omit<Property, "id" | "images" | "createdAt" | "updatedAt" | "publishedAt"> & { publishedAt?: Date | null };

export interface PropertyStore {
  create(data: NewProperty, now: Date): Promise<Property>;
  get(id: string): Promise<Property | null>;
  update(id: string, patch: Partial<Omit<Property, "id" | "ownerId" | "images" | "createdAt">>, now: Date): Promise<Property | null>;
  delete(id: string): Promise<boolean>;
  listByOwner(ownerId: string): Promise<Property[]>;
  countActiveByOwner(ownerId: string): Promise<number>;
  countByStatus(): Promise<Record<PropertyStatus, number>>;
  listPublished(limit: number): Promise<Property[]>;
  /** صف ناظر: قدیمی‌ترین‌ها اول */
  listByStatus(status: PropertyStatus, limit: number): Promise<Property[]>;
  addImage(img: Omit<PropertyImage, "id">): Promise<PropertyImage>;
  getImage(id: string): Promise<PropertyImage | null>;
  deleteImage(id: string): Promise<boolean>;
  /** وضعیت جدید علاقه‌مندی را برمی‌گرداند (true = اضافه شد) */
  toggleFavorite(userId: string, propertyId: string): Promise<boolean>;
  listFavoriteIds(userId: string): Promise<string[]>;
  listFavorites(userId: string): Promise<Property[]>;
  /** تعداد علاقه‌مندان هر آگهی (فقط عدد، بدون هویت) */
  countFavoritesFor(propertyIds: string[]): Promise<Record<string, number>>;
}

export interface StorageProvider {
  put(key: string, data: Buffer, contentType: string): Promise<void>;
  delete(key: string): Promise<void>;
  /** نشانی عمومی نمایش فایل */
  urlFor(key: string): string;
}

export type PropertyErrorCode = "VALIDATION" | "NOT_FOUND" | "FORBIDDEN" | "UNAUTHENTICATED" | "CONFLICT" | "LIMIT" | "BAD_IMAGE";

export class PropertyError extends Error {
  constructor(public readonly code: PropertyErrorCode, message: string, public readonly fields?: Record<string, string>) {
    super(message);
    this.name = "PropertyError";
  }
}
