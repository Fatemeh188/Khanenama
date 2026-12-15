import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHero } from "@/components/ui/PageHero";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { SearchBar } from "@/components/listing/SearchBar";
import { ListingResults } from "@/components/listing/ListingPage";
import { KIND_LABEL, type PropertyKind } from "@/data/demo/types";
import { buildQuery } from "@/lib/listing-query";

export const metadata: Metadata = { title: "خرید ملک", description: "جست‌وجو و مقایسه‌ی آگهی‌های خرید ملک در تهران" };

type Params = Promise<Record<string, string | string[] | undefined>>;
const KIND_ICON: Record<PropertyKind, "home" | "floors" | "pin" | "shield"> = { apartment: "floors", villa: "home", land: "pin", commercial: "shield" };

export default async function BuyPage({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const str = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : undefined);
  return (
    <>
      <PageHero title="خرید ملک" subtitle="با خیال راحت، خانه دلخواهت را پیدا کن.">
        <div className="mt-3 max-w-5xl">
          <SearchBar mode="buy" action="/buy" defaults={{ neighborhood: str("neighborhood"), area: str("area"), bedrooms: str("bedrooms"), price: str("price") }} />
        </div>
      </PageHero>
      <ListingResults
        basePath="/buy"
        params={params}
        transactions={["SALE"]}
        aside={
          <>
            <Card className="p-4">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold"><Icon name="pin" size={18} />جست‌وجو روی نقشه</h2>
              <div className="relative overflow-hidden rounded-[var(--radius-control)]">
                <Image src="/demo/misc/map-buy.jpg" alt="پیش‌نمایش نقشه (نمونه)" width={800} height={600} className="h-44 w-full object-cover" />
                <span className="absolute inset-x-2 bottom-2 rounded-lg bg-cream-50/95 px-3 py-2 text-center text-xs font-semibold text-ink-800">نقشه‌ی تعاملی در فاز ۴ فعال می‌شود</span>
              </div>
            </Card>
            <Card className="p-4">
              <h2 className="mb-3 text-sm font-extrabold">دسته‌بندی سریع</h2>
              <ul className="flex flex-col gap-1.5">
                {(Object.keys(KIND_LABEL) as PropertyKind[]).map((k) => (
                  <li key={k}>
                    <Link href={`/buy${buildQuery(params, { kind: k, page: undefined })}`} aria-current={str("kind") === k ? "true" : undefined}
                      className="flex items-center gap-2.5 rounded-[var(--radius-control)] bg-cream-100 px-3 py-2.5 text-sm font-semibold hover:bg-sand-300/60 aria-[current=true]:bg-brown-700 aria-[current=true]:text-on-brand">
                      <Icon name={KIND_ICON[k]} size={18} />{KIND_LABEL[k]}
                    </Link>
                  </li>
                ))}
                {str("kind") && <li><Link href={`/buy${buildQuery(params, { kind: undefined, page: undefined })}`} className="block px-3 py-1 text-xs text-ink-500 underline">همه‌ی دسته‌ها</Link></li>}
              </ul>
            </Card>
            <Link href="/price-check" className="rounded-[var(--radius-card)] bg-gradient-to-l from-sand-300 to-cream-200 p-5 shadow-[var(--shadow-card)]">
              <h2 className="flex items-center gap-2 font-extrabold"><Icon name="shield" size={20} />بررسی قیمت ملک</h2>
              <p className="mt-1 text-sm text-ink-800/80">آیا قیمت این ملک منصفانه است؟</p>
              <span className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] bg-cream-50 px-4 text-sm font-semibold text-ink-800">بررسی قیمت <Icon name="arrowLeft" size={16} /></span>
            </Link>
          </>
        }
      />
    </>
  );
}
