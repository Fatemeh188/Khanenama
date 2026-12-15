"use client";

import { useEffect, useRef, useState } from "react";
import { resolveMapConfig } from "@/lib/map-config";
import type { MapPoint } from "@/lib/map-points";

/**
 * نقشه‌ی همه‌ی آگهی‌ها (MapLibre). هر آگهی یک برچسب قیمت است که با کلیک، کارت کوچک و لینک آگهی را باز می‌کند.
 * متن‌ها فقط با textContent ساخته می‌شوند (بدون innerHTML).
 */
export function ListingsMap({ points }: { points: MapPoint[] }) {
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
          center: [51.41, 35.78],
          zoom: 11,
          attributionControl: { compact: true },
          style: cfg.styleUrl ?? {
            version: 8,
            sources: { osm: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, maxzoom: 19, attribution: "© مشارکت‌کنندگان OpenStreetMap" } },
            layers: [{ id: "osm", type: "raster", source: "osm" }],
          },
        });
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-left");
        const bounds = new maplibre.LngLatBounds();
        for (const p of points) {
          const el = document.createElement("button");
          el.type = "button";
          el.setAttribute("aria-label", `${p.title}${p.label ? ` — ${p.label}` : ""}`);
          el.className = "rounded-full border border-white bg-brown-700 px-2.5 py-1 text-xs font-bold text-white shadow-md hover:bg-brown-800";
          el.textContent = p.label || "آگهی";
          const box = document.createElement("div");
          box.dir = "rtl";
          box.style.cssText = "font:600 13px Vazirmatn,sans-serif;color:#2b1f16;min-width:150px";
          const title = document.createElement("div");
          title.textContent = p.title;
          const meta = document.createElement("div");
          meta.style.cssText = "font-weight:400;font-size:12px;margin:2px 0 6px";
          meta.textContent = p.approximate ? `${p.neighborhood} (مکان تقریبی)` : p.neighborhood;
          const link = document.createElement("a");
          link.href = `/properties/${encodeURIComponent(p.id)}`;
          link.textContent = "مشاهده‌ی آگهی";
          link.style.cssText = "color:#6b4423;text-decoration:underline";
          box.append(title, meta, link);
          const popup = new maplibre.Popup({ offset: 16, closeButton: true }).setDOMContent(box);
          new maplibre.Marker({ element: el }).setLngLat([p.lng, p.lat]).setPopup(popup).addTo(map);
          bounds.extend([p.lng, p.lat]);
        }
        if (points.length > 1) map.fitBounds(bounds, { padding: 60, maxZoom: 14, duration: 0 });
        else if (points[0]) map.setCenter([points[0].lng, points[0].lat]);
        map.on("error", () => undefined);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => { cancelled = true; map?.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points]);

  if (failed) return <p className="rounded-[var(--radius-control)] bg-cream-100 p-4 text-sm text-ink-800/80">نقشه بارگذاری نشد. می‌توانید فهرست آگهی‌ها را ببینید.</p>;
  return <div ref={ref} role="region" aria-label="نقشه‌ی آگهی‌ها" className="h-[70vh] min-h-[420px] w-full overflow-hidden rounded-[var(--radius-card)] border border-sand-300 bg-sand-300/40" />;
}
