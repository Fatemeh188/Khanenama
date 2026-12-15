"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { SearchBar, type SearchMode } from "@/components/listing/SearchBar";

const TABS: Array<{ mode: SearchMode; label: string; action: string; type?: string }> = [
  { mode: "buy", label: "خرید", action: "/buy" },
  { mode: "rent", label: "اجاره", action: "/rent", type: "rent" },
  { mode: "full", label: "رهن کامل", action: "/rent", type: "full" },
];

/** تب‌های خرید/اجاره/رهن + نوار جستجو (تنها بخش تعاملی صفحه‌ی اصلی). */
export function HomeHero() {
  const [mode, setMode] = useState<SearchMode>("buy");
  const tab = TABS.find((t) => t.mode === mode) ?? (TABS[0] as (typeof TABS)[number]);
  return (
    <div className="mt-4 max-w-5xl">
      <div role="tablist" aria-label="نوع معامله" className="mb-2 flex gap-1.5">
        {TABS.map((t) => (
          <button key={t.mode} role="tab" type="button" aria-selected={mode === t.mode} onClick={() => setMode(t.mode)}
            className={cn("rounded-full px-5 py-2 text-sm font-bold transition-colors", mode === t.mode ? "bg-cream-50 text-ink-800" : "bg-cream-50/15 text-on-brand hover:bg-cream-50/25")}>
            {t.label}
          </button>
        ))}
      </div>
      <SearchBar key={tab.mode} mode={tab.mode} action={tab.action} typeValue={tab.type} />
    </div>
  );
}
