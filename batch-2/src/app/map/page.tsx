import type { Metadata } from "next";
import Link from "next/link";
import { ListingsMap } from "@/components/listing/ListingsMap";
import { DemoNotice } from "@/components/listing/DemoNotice";
import { isLiveData } from "@/modules/property/container";
import { loadListings } from "@/modules/property/listing-source";
import { toMapPoints } from "@/lib/map-points";
import { formatNumber } from "@/lib/format/number";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "نقشه‌ی آگهی‌ها", description: "آگهی‌های خرید و اجاره را روی نقشه ببینید." };
export const dynamic = "force-dynamic";

const TABS = [["", "همه"], ["sale", "خرید"], ["rent", "اجاره و رهن"]] as const;

export default async function MapPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const type = typeof sp.type === "string" ? sp.type : "";
  const all = await loadListings();
  const items = all.filter((p) => (type === "sale" ? p.transaction === "SALE" : type === "rent" ? p.transaction !== "SALE" : true));
  const points = toMapPoints(items);
  const approx = points.some((p) => p.approximate);
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">نقشه‌ی آگهی‌ها</h1>
        <nav aria-label="نوع معامله" className="flex gap-2">
          {TABS.map(([v, label]) => (
            <Link key={v} href={v ? `/map?type=${v}` : "/map"} aria-current={type === v ? "true" : undefined}
              className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", type === v ? "border-brown-700 bg-brown-700 text-on-brand" : "border-sand-300 bg-cream-50 text-ink-800 hover:bg-cream-100")}>{label}</Link>
          ))}
        </nav>
      </div>
      {!isLiveData() && <DemoNotice />}
      <p className="text-sm text-ink-700/80">{formatNumber(points.length, 0)} آگهی روی نقشه. مکان‌ها تقریبی‌اند و آدرس دقیق نمایش داده نمی‌شود.{approx && " در حالت نمایشی، پین‌ها در مرکز تقریبی محله قرار گرفته‌اند."}</p>
      {points.length === 0 ? <p className="rounded-[var(--radius-card)] bg-cream-100 p-6 text-center text-sm">آگهی‌ای با مکان برای نمایش نیست.</p> : <ListingsMap points={points} />}
    </div>
  );
}
