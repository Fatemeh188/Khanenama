import { createHmac } from "node:crypto";
import { TEHRAN_BOUNDS } from "../../data/neighborhoods";

/**
 * مختصات تقریبی عمومی: جابه‌جایی ثابت و قطعی (برای هر آگهی همیشه یکسان) در شعاع ~۱۰۰ تا ۲۵۰ متر.
 * چون از راز سرور و شناسه‌ی آگهی ساخته می‌شود، با رفرش صفحه تغییر نمی‌کند (جلوگیری از میانگین‌گیری برای یافتن مکان دقیق)
 * و بدون راز، جابه‌جایی قابل برعکس‌کردن نیست.
 */
export function approximateLocation(secret: string, propertyId: string, lat: number, lng: number): { lat: number; lng: number } {
  const h = createHmac("sha256", secret).update(`loc:${propertyId}`).digest();
  const angle = (h.readUInt32BE(0) / 0xffffffff) * 2 * Math.PI;
  const meters = 100 + (h.readUInt32BE(4) / 0xffffffff) * 150;
  const dLat = (meters * Math.sin(angle)) / 111_320;
  const dLng = (meters * Math.cos(angle)) / (111_320 * Math.cos((lat * Math.PI) / 180));
  return {
    lat: Math.min(TEHRAN_BOUNDS.maxLat, Math.max(TEHRAN_BOUNDS.minLat, Number((lat + dLat).toFixed(5)))),
    lng: Math.min(TEHRAN_BOUNDS.maxLng, Math.max(TEHRAN_BOUNDS.minLng, Number((lng + dLng).toFixed(5)))),
  };
}

export { distanceMeters, circlePolygon } from "./geo";
