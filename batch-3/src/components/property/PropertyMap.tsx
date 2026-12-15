"use client";

import { useEffect, useRef, useState } from "react";
import { circlePolygon } from "@/modules/property/geo";
import { resolveMapConfig } from "@/lib/map-config";

/**
 * نقشه‌ی MapLibre؛ پیش‌فرض کاشی‌های OpenStreetMap، یا استایل ارائه‌دهنده‌ی تنظیم‌شده در NEXT_PUBLIC_MAP_STYLE_URL (مثلاً نشان).
 * مختصات ورودی همیشه «عمومی/تقریبی» است؛ دایره، محدوده‌ی تقریبی را نشان می‌دهد نه مکان دقیق.
 */
export function PropertyMap({ lat, lng, radiusM = 250, label }: { lat: number; lng: number; radiusM?: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const cfg = resolveMapConfig(process.env.NEXT_PUBLIC_MAP_STYLE_URL);

  useEffect(() => {
    let map: import("maplibre-gl").Map | undefined;
    let cancelled = false;
    (async () => {
      try {
        const maplibre = await import("maplibre-gl");
        if (cancelled || !ref.current) return;
        map = new maplibre.Map({
          container: ref.current,
          center: [lng, lat],
          zoom: 14,
          attributionControl: { compact: true },
          style: cfg.styleUrl ?? {
            version: 8,
            sources: { osm: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, maxzoom: 19, attribution: "© مشارکت‌کنندگان OpenStreetMap" } },
            layers: [{ id: "osm", type: "raster", source: "osm" }],
          },
        });
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-left");
        map.on("load", () => {
          map?.addSource("area", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [circlePolygon(lat, lng, radiusM)] } } });
          map?.addLayer({ id: "area-fill", type: "fill", source: "area", paint: { "fill-color": "#8b5e3c", "fill-opacity": 0.22 } });
          map?.addLayer({ id: "area-line", type: "line", source: "area", paint: { "line-color": "#6b4423", "line-width": 2 } });
        });
        map.on("error", () => undefined);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => { cancelled = true; map?.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng, radiusM]);

  if (failed) return <p className="rounded-[var(--radius-control)] bg-cream-100 p-4 text-sm text-ink-800/80">نقشه بارگذاری نشد. محله: {label}</p>;
  return <div ref={ref} role="img" aria-label={`نقشه‌ی محدوده‌ی تقریبی ${label}`} className="h-72 w-full overflow-hidden rounded-[var(--radius-control)] bg-sand-300/40" />;
}
