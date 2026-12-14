import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "sale" | "rent" | "featured" | "neutral" | "success" | "demo";

const tones: Record<Tone, string> = {
  sale: "bg-brown-700 text-cream-50",
  rent: "bg-rent-600 text-white",
  featured: "bg-brown-800 text-gold-500",
  neutral: "bg-sand-300/70 text-brown-800",
  success: "bg-success-600/10 text-success-600",
  /** برچسب اجباری برای هر داده‌ی نمایشی */
  demo: "bg-gold-500/15 text-brown-700 border border-gold-500/40",
};

export function Badge({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold", tones[tone], className)}>
      {children}
    </span>
  );
}

/** «داده‌ی نمایشی» — طبق قانون پروژه هر آمار غیرواقعی باید این برچسب را داشته باشد. */
export function DemoBadge() {
  return <Badge tone="demo">داده‌ی نمایشی</Badge>;
}
