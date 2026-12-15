import type { DemoAgent } from "../../data/demo/types";
import type { PublicAgent } from "./types";

/** نگاشت مشاور واقعی به شکل کارت/پروفایل موجود. امتیاز و نظر برای مشاور واقعی وجود ندارد (reviewCount=0 ⇒ نمایش داده نمی‌شود). */
export function toDemoAgent(a: PublicAgent): DemoAgent {
  return { id: a.id, name: a.displayName, agency: a.agency ?? "مشاور مستقل", photo: "", rating: 0, reviewCount: 0, experienceYears: a.experienceYears, activeListings: a.activeListings, neighborhoods: a.neighborhoods, services: a.services, bio: a.bio, verified: true };
}
