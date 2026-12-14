import type { InputHTMLAttributes, SelectHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

const control =
  "h-11 w-full rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 px-4 text-sm text-brown-900 placeholder:text-brown-500/60 focus:border-brown-500";

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(control, className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(control, "appearance-none pe-9", className)} {...rest}>
      {children}
    </select>
  );
}

export function Field({ label, hint, error, htmlFor, children }: { label: string; hint?: string; error?: string; htmlFor: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-brown-800">{label}</label>
      {children}
      {error ? <p role="alert" className="text-xs text-danger-600">{error}</p> : hint ? <p className="text-xs text-brown-500">{hint}</p> : null}
    </div>
  );
}
