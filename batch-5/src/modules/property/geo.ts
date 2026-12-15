/** ریاضیات جغرافیایی خالص — بدون وابستگی به Node؛ امن برای کامپوننت‌های مرورگر. */
/** فاصله‌ی تقریبی (متر) بین دو نقطه — Haversine */
export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

/** چندضلعی تقریبی دایره (GeoJSON، ترتیب [lng, lat]) برای نمایش «محدوده‌ی تقریبی» روی نقشه */
export function circlePolygon(lat: number, lng: number, radiusM: number, steps = 48): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    pts.push([
      Number((lng + (radiusM * Math.cos(a)) / (111_320 * Math.cos((lat * Math.PI) / 180))).toFixed(6)),
      Number((lat + (radiusM * Math.sin(a)) / 111_320).toFixed(6)),
    ]);
  }
  return pts;
}
