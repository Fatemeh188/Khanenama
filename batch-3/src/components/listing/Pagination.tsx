import Link from "next/link";
import { cn } from "@/lib/cn";
import { buildQuery } from "@/lib/listing-query";
import { formatNumber } from "@/lib/format/number";
import { Icon } from "@/components/ui/Icon";

type Raw = Record<string, string | string[] | undefined>;

/** صفحه‌بندی مبتنی بر لینک (بدون JS)، با ارقام فارسی و حفظ فیلترها. */
export function Pagination({ page, pageCount, basePath, params }: { page: number; pageCount: number; basePath: string; params: Raw }) {
  if (pageCount <= 1) return null;
  const href = (n: number) => `${basePath}${buildQuery(params, { page: n > 1 ? String(n) : undefined })}`;
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1).filter((n) => n === 1 || n === pageCount || Math.abs(n - page) <= 1);
  const items: Array<number | "gap"> = [];
  pages.forEach((n, i) => { if (i && n - (pages[i - 1] as number) > 1) items.push("gap"); items.push(n); });
  const box = "inline-flex h-10 min-w-10 items-center justify-center rounded-[var(--radius-control)] px-3 text-sm font-semibold";

  return (
    <nav aria-label="صفحه‌بندی" className="mt-8 flex items-center justify-center gap-2">
      {page > 1 && <Link href={href(page - 1)} rel="prev" aria-label="صفحه‌ی قبل" className={cn(box, "border border-sand-300 bg-cream-50 hover:bg-cream-200")}><Icon name="arrowLeft" size={16} className="rotate-180" /></Link>}
      {items.map((it, i) => it === "gap"
        ? <span key={`g${i}`} className="px-1 text-ink-500">…</span>
        : <Link key={it} href={href(it)} aria-current={it === page ? "page" : undefined}
            className={cn(box, it === page ? "bg-brown-700 text-on-brand" : "border border-sand-300 bg-cream-50 hover:bg-cream-200")}>{formatNumber(it, 0)}</Link>)}
      {page < pageCount && <Link href={href(page + 1)} rel="next" aria-label="صفحه‌ی بعد" className={cn(box, "border border-sand-300 bg-cream-50 hover:bg-cream-200")}><Icon name="arrowLeft" size={16} /></Link>}
    </nav>
  );
}
