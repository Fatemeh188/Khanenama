"use client";

import { useEffect, useRef, useState } from "react";

export interface LatLng { lat: number; lng: number }

/** انتخاب موقعیت دقیق با کلیک/کشیدن نشانگر. مختصات دقیق خصوصی می‌ماند؛ در نمای عمومی فقط محدوده‌ی تقریبی دیده می‌شود. */
export function LocationPicker({ center, value, onChange }: { center: LatLng; value: LatLng | null; onChange: (v: LatLng) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("maplibre-gl").Map | null>(null);
  const markerRef = useRef<import("maplibre-gl").Marker | null>(null);
  const cb = useRef(onChange);
  const [failed, setFailed] = useState(false);
  cb.current = onChange;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const maplibre = await import("maplibre-gl");
        if (cancelled || !ref.current) return;
        const map = new maplibre.Map({
          container: ref.current,
          center: [(value ?? center).lng, (value ?? center).lat],
          zoom: 13,
          attributionControl: { compact: true },
          style: { version: 8, sources: { osm: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, maxzoom: 19, attribution: "© مشارکت‌کنندگان OpenStreetMap" } }, layers: [{ id: "osm", type: "raster", source: "osm" }] },
        });
        mapRef.current = map;
        const place = (p: LatLng) => {
          if (!markerRef.current) {
            const m = new maplibre.Marker({ draggable: true, color: "#6b4423" }).setLngLat([p.lng, p.lat]).addTo(map);
            m.on("dragend", () => { const ll = m.getLngLat(); cb.current({ lat: Number(ll.lat.toFixed(6)), lng: Number(ll.lng.toFixed(6)) }); });
            markerRef.current = m;
          } else markerRef.current.setLngLat([p.lng, p.lat]);
        };
        if (value) place(value);
        map.on("click", (e) => { const p = { lat: Number(e.lngLat.lat.toFixed(6)), lng: Number(e.lngLat.lng.toFixed(6)) }; place(p); cb.current(p); });
      } catch { if (!cancelled) setFailed(true); }
    })();
    return () => { cancelled = true; markerRef.current = null; mapRef.current?.remove(); mapRef.current = null; };
    // نقشه فقط یک‌بار ساخته می‌شود؛ تغییر محله با اثر بعدی جابه‌جا می‌شود
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { if (!value) mapRef.current?.flyTo({ center: [center.lng, center.lat], zoom: 14 }); }, [center.lat, center.lng, value]);

  if (failed) return <p className="rounded-[var(--radius-control)] bg-cream-100 p-4 text-sm text-ink-800/80">نقشه بارگذاری نشد؛ موقعیت به‌صورت پیش‌فرض مرکز محله ثبت می‌شود.</p>;
  return <div ref={ref} role="application" aria-label="انتخاب موقعیت ملک روی نقشه (با کلیک)" className="h-72 w-full overflow-hidden rounded-[var(--radius-control)] bg-sand-300/40" />;
}
