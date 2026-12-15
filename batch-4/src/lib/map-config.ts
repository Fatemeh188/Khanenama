/**
 * پیکربندی نقشه. پیش‌فرض OpenStreetMap. برای «نشان» (یا هر ارائه‌دهنده‌ی سازگار با MapLibre) آدرس کامل استایل
 * (با کلید عمومی مخصوص وب، از پنل ارائه‌دهنده) در NEXT_PUBLIC_MAP_STYLE_URL گذاشته می‌شود؛ هیچ آدرسی در کد حدس زده نشده است.
 */
export interface MapConfig { styleUrl: string | null; origin: string | null }

export function resolveMapConfig(styleUrl: string | undefined | null): MapConfig {
  const raw = (styleUrl ?? "").trim();
  if (!raw) return { styleUrl: null, origin: null };
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:") return { styleUrl: null, origin: null };
    return { styleUrl: u.toString(), origin: u.origin };
  } catch { return { styleUrl: null, origin: null }; }
}
