import Link from "next/link";
import type { ReactNode } from "react";

export type EmptyKind = "inbox" | "heart" | "search" | "calendar" | "home" | "bell" | "chart";

/** تصویرهای ساده‌ی خطی (بدون فایل تصویر؛ رنگ از توکن‌ها، پس در حالت تیره هم درست است). */
function Art({ kind }: { kind: EmptyKind }) {
  const c = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const shapes: Record<EmptyKind, ReactNode> = {
    inbox: <><path {...c} d="M20 34h60l8 26v20a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6V60l8-26Z" /><path {...c} d="M12 60h24l4 8h20l4-8h24" /><path {...c} d="M40 20l10-8 10 8" opacity=".5" /></>,
    heart: <><path {...c} d="M50 82S18 62 18 40a16 16 0 0 1 32-5 16 16 0 0 1 32 5c0 22-32 42-32 42Z" /><path {...c} d="M34 30c-4 1-8 5-8 10" opacity=".5" /></>,
    search: <><circle {...c} cx="44" cy="44" r="22" /><path {...c} d="m61 61 20 20" /><path {...c} d="M34 44h20M44 34v20" opacity=".5" /></>,
    calendar: <><rect {...c} x="14" y="22" width="72" height="62" rx="8" /><path {...c} d="M14 40h72M32 14v16M68 14v16" /><path {...c} d="M30 56h10M45 56h10M60 56h10M30 70h10M45 70h10" opacity=".5" /></>,
    home: <><path {...c} d="M12 48 50 16l38 32" /><path {...c} d="M22 42v40h56V42" /><path {...c} d="M42 82V60h16v22" opacity=".5" /></>,
    bell: <><path {...c} d="M24 66V44a26 26 0 0 1 52 0v22l6 8H18l6-8Z" /><path {...c} d="M42 82h16" /><path {...c} d="M50 12v6" opacity=".5" /></>,
    chart: <><path {...c} d="M14 82h72M22 70V50M42 70V34M62 70V44M82 70V24" /><path {...c} d="m22 40 20-14 20 8 20-18" opacity=".5" /></>,
  };
  return <svg viewBox="0 0 100 100" width="112" height="112" aria-hidden="true" focusable="false" className="text-ink-500">{shapes[kind]}</svg>;
}

/** حالت خالی خوش‌ظاهر با تصویر، توضیح و یک دکمه‌ی راهنما. */
export function EmptyBlock({ kind, title, hint, action }: { kind: EmptyKind; title: string; hint?: string; action?: { href: string; label: string } }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-sand-400 bg-cream-50 px-6 py-12 text-center">
      <span className="flex h-28 w-28 items-center justify-center rounded-full bg-sand-300/40"><Art kind={kind} /></span>
      <h2 className="text-lg font-extrabold">{title}</h2>
      {hint && <p className="max-w-md text-sm leading-7 text-ink-800/80">{hint}</p>}
      {action && <Link href={action.href} className="mt-1 inline-flex h-10 items-center rounded-[var(--radius-control)] bg-brown-700 px-5 text-sm font-semibold text-on-brand hover:bg-brown-800">{action.label}</Link>}
    </div>
  );
}
