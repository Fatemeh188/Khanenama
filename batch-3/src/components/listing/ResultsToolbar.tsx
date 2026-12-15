import Link from "next/link";
import { cn } from "@/lib/cn";
import { buildQuery, SORT_LABEL, type SortKey } from "@/lib/listing-query";
import { formatNumber } from "@/lib/format/number";
import { Icon } from "@/components/ui/Icon";

type Raw = Record<string, string | string[] | undefined>;

/** شمارنده‌ی نتایج + مرتب‌سازی + نمای شبکه/لیست (همه با لینک؛ بدون JS). */
export function ResultsToolbar({ total, sort, view, basePath, params }: { total: number; sort: SortKey; view: "grid" | "list"; basePath: string; params: Raw }) {
  const q = (patch: Record<string, string | undefined>) => `${basePath}${buildQuery(params, { page: undefined, ...patch })}`;
  const viewBtn = (active: boolean) => cn("inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)]", active ? "bg-brown-700 text-on-brand" : "bg-cream-50 text-ink-700 border border-sand-300");
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-sand-300/60 bg-cream-50 p-3">
      <div className="flex items-center gap-2">
        <Link href={q({ view: undefined })} aria-label="نمای شبکه‌ای" aria-current={view === "grid" ? "true" : undefined} className={viewBtn(view === "grid")}><Icon name="area" size={18} /></Link>
        <Link href={q({ view: "list" })} aria-label="نمای فهرستی" aria-current={view === "list" ? "true" : undefined} className={viewBtn(view === "list")}><Icon name="menu" size={18} /></Link>
      </div>
      <p className="text-sm font-bold">تعداد نتایج: {formatNumber(total, 0)} مورد</p>
      <div className="flex flex-wrap items-center gap-1.5 text-sm">
        <span className="text-ink-500">مرتب‌سازی:</span>
        {(Object.keys(SORT_LABEL) as SortKey[]).map((k) => (
          <Link key={k} href={q({ sort: k === "newest" ? undefined : k })} aria-current={sort === k ? "true" : undefined}
            className={cn("rounded-full px-3 py-1.5 font-semibold", sort === k ? "bg-brown-700 text-on-brand" : "text-ink-800 hover:bg-cream-200")}>
            {SORT_LABEL[k]}
          </Link>
        ))}
      </div>
    </div>
  );
}
