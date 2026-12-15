import type { ReactNode } from "react";
import { PropertyCard } from "@/components/property/PropertyCard";
import { Pagination } from "./Pagination";
import { ResultsToolbar } from "./ResultsToolbar";
import { EmptyState } from "./EmptyState";
import { DemoNotice } from "./DemoNotice";
import { isLiveData } from "@/modules/property/container";
import { loadFavoriteState, loadListings } from "@/modules/property/listing-source";
import { buildQuery, parseListingParams, queryListings } from "@/lib/listing-query";
import type { TransactionType } from "@/data/demo/types";
import { cn } from "@/lib/cn";
import Link from "next/link";
import { getPoiIndex } from "@/modules/poi/container";
import { PROXIMITY_STEPS } from "@/modules/poi";
import { formatNumber } from "@/lib/format/number";
import { SaveSearchButton } from "./SaveSearchButton";

type Raw = Record<string, string | string[] | undefined>;

/** بدنه‌ی مشترک صفحه‌های خرید و اجاره: فیلتر → نتایج → صفحه‌بندی. `aside` ستون کناری است. */
export async function ListingResults({ basePath, params, transactions, aside }: { basePath: string; params: Raw; transactions: TransactionType[]; aside: ReactNode }) {
  const filters = parseListingParams(params, { transactions });
  const [all, fav] = await Promise.all([loadListings(), loadFavoriteState()]);
  const poi = getPoiIndex();
  const result = queryListings(all, filters, undefined, poi.available ? poi.nearest : undefined);
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[19rem_1fr]">
      <aside className="flex flex-col gap-4 lg:order-none">{aside}</aside>
      <section aria-label="نتایج جستجو" className="flex min-w-0 flex-col gap-4">
        {!isLiveData() && <DemoNotice />}
        {isLiveData() && (basePath === "/buy" || basePath === "/rent") && <SaveSearchButton basePath={basePath} params={params} signedIn={fav.signedIn} />}
        {poi.available && (
          <div className="flex flex-col gap-2 rounded-[var(--radius-card)] border border-sand-300 bg-cream-50 p-3 text-sm">
            {([["metro", "nearMetro", "نزدیک مترو", filters.nearMetro], ["school", "nearSchool", "نزدیک مدرسه", filters.nearSchool]] as const).filter(([t]) => poi.has(t)).map(([t, key, label, cur]) => (
              <div key={t} className="flex flex-wrap items-center gap-2">
                <span className="font-bold">{label}:</span>
                {PROXIMITY_STEPS.map((s) => <Link key={s} href={`${basePath}${buildQuery(params, { [key]: cur === s ? undefined : String(s), page: undefined })}`} aria-current={cur === s ? "true" : undefined} className="rounded-full border border-sand-300 px-3 py-1 aria-[current=true]:bg-brown-700 aria-[current=true]:text-on-brand">تا {formatNumber(s, 0)} متر</Link>)}
              </div>
            ))}
            <p className="text-[11px] text-ink-500">فاصله‌ی مستقیم از مختصات تقریبی آگهی؛ داده‌ی مکان‌ها © مشارکت‌کنندگان OpenStreetMap.</p>
          </div>
        )}
        <ResultsToolbar total={result.total} sort={filters.sort} view={filters.view} basePath={basePath} params={params} />
        {result.items.length === 0 ? (
          <EmptyState resetHref={basePath} />
        ) : (
          <div className={cn("grid gap-5", filters.view === "list" ? "grid-cols-1" : "sm:grid-cols-2 xl:grid-cols-3")}>
            {result.items.map((p, i) => <PropertyCard key={p.id} property={p} layout={filters.view} priority={i < 3} favorite={{ signedIn: fav.signedIn, isFavorite: fav.ids.has(p.id) }} />)}
          </div>
        )}
        <Pagination page={result.page} pageCount={result.pageCount} basePath={basePath} params={params} />
      </section>
    </div>
  );
}
