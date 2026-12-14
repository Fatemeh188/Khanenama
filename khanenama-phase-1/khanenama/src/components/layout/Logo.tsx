import Link from "next/link";
import { SITE } from "@/config/nav";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label={`${SITE.name} — صفحه اصلی`}>
      <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true" className={light ? "text-cream-50" : "text-brown-700"}>
        <path d="M5 24 24 7l19 17M11 21v20h26V21M20 41V29h8v12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <span className="flex flex-col leading-tight">
        <span className={`text-xl font-extrabold ${light ? "text-cream-50" : "text-brown-900"}`}>{SITE.name}</span>
        <span className={`hidden text-[11px] sm:block ${light ? "text-cream-200" : "text-brown-500"}`}>{SITE.tagline}</span>
      </span>
    </Link>
  );
}
