import type { DemoProperty } from "../../data/demo/types";
import type { Property } from "./types";

/**
 * نگاشت «آگهی واقعی» به شکل کارت/صفحه‌ی موجود (DemoProperty) تا UI یکی بماند.
 * ورودی باید از PropertyService.toPublic عبور کرده باشد؛ این تابع فقط مختصات تقریبی را در lat/lng می‌گذارد.
 * مشاور، امتیاز و «ویژه» برای آگهی‌های واقعی وجود ندارد (reviewCount=0 ⇒ امتیاز نمایش داده نمی‌شود).
 */
export function toListing(p: Property): DemoProperty {
  return {
    id: p.id,
    title: p.title,
    kind: p.kind,
    transaction: p.transaction,
    city: p.city,
    neighborhood: p.neighborhood,
    district: p.district,
    area: p.area,
    bedrooms: p.bedrooms,
    floor: p.floor,
    totalFloors: p.totalFloors,
    age: p.age,
    ...(p.price != null ? { price: p.price } : {}),
    ...(p.deposit != null ? { deposit: p.deposit } : {}),
    ...(p.monthlyRent != null ? { monthlyRent: p.monthlyRent } : {}),
    amenities: p.amenities,
    images: [...p.images].sort((a, b) => a.sortOrder - b.sortOrder).map((i) => i.url),
    featured: false,
    rating: 0,
    reviewCount: 0,
    agentId: "",
    description: p.description,
    publishedOrder: (p.publishedAt ?? p.createdAt).getTime(),
    live: true,
    lat: p.lat,
    lng: p.lng,
  };
}
