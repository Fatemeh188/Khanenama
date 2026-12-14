import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Card({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-[var(--radius-card)] border border-sand-300/60 bg-cream-50 shadow-[var(--shadow-card)]", className)}
      {...rest}
    >
      {children}
    </div>
  );
}

/** کارت قهوه‌ای تیره (مثل «مشاوران برتر ماه» در طراحی) */
export function DarkCard({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("rounded-[var(--radius-card)] bg-brown-700 text-cream-50 shadow-[var(--shadow-card)]", className)} {...rest}>
      {children}
    </div>
  );
}

export function CardTitle({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <h3 className="flex items-center gap-2 text-base font-bold text-brown-900">
      {icon}
      {children}
    </h3>
  );
}
