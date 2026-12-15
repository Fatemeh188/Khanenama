"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { THEME_KEY, isThemePref, nextPref, resolveTheme, type ThemePref } from "@/lib/theme";

const LABEL: Record<ThemePref, string> = { light: "حالت روشن", dark: "حالت تیره", system: "مطابق سیستم" };
const ICON = { light: "sun", dark: "moon", system: "monitor" } as const;

function apply(pref: ThemePref) {
  const dark = typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute("data-theme", resolveTheme(pref, dark));
}

/** دکمه‌ی چرخشی روشن ← تیره ← سیستم؛ انتخاب در localStorage می‌ماند (در صورت مسدود بودن، فقط همین نشست). */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const [pref, setPref] = useState<ThemePref>("system");
  useEffect(() => {
    try { const v = localStorage.getItem(THEME_KEY); if (isThemePref(v)) setPref(v); } catch { /* ignore */ }
  }, []);
  // اگر روی «سیستم» است و تنظیم سیستم عوض شد، دنبال کن
  useEffect(() => {
    if (pref !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => apply("system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [pref]);
  function toggle() {
    const n = nextPref(pref);
    setPref(n);
    try { localStorage.setItem(THEME_KEY, n); } catch { /* ignore */ }
    apply(n);
  }
  return (
    <button type="button" onClick={toggle} aria-label={`تغییر پوسته؛ اکنون: ${LABEL[pref]}`} title={LABEL[pref]}
      className={`inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] text-ink-800 hover:bg-cream-200 ${className}`}>
      <Icon name={ICON[pref]} size={20} />
    </button>
  );
}
