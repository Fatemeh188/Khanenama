import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/ui/PageHero";
import { FilterPanel } from "@/components/listing/FilterPanel";
import { ListingResults } from "@/components/listing/ListingPage";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "اجاره و رهن ملک", description: "آگهی‌های اجاره و رهن کامل ملک در تهران" };

type Params = Promise<Record<string, string | string[] | undefined>>;

export default async function RentPage({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const type = typeof params.type === "string" ? params.type : "";
  const tabs = [["", "همه"], ["rent", "رهن و اجاره"], ["full", "رهن کامل"]] as const;
  return (
    <>
      <PageHero title="اجاره ملک" subtitle="زندگی در خانه‌ی ایده‌آل، حتی برای مدتی کوتاه‌تر">
        <nav aria-label="نوع قرارداد" className="mt-3 flex flex-wrap gap-2">
          {tabs.map(([v, l]) => (
            <Link key={v} href={v ? `/rent?type=${v}` : "/rent"} aria-current={type === v ? "page" : undefined}
              className={cn("rounded-full px-4 py-1.5 text-sm font-semibold", type === v ? "bg-cream-50 text-ink-800" : "bg-cream-50/15 text-on-brand hover:bg-cream-50/25")}>
              {l}
            </Link>
          ))}
        </nav>
      </PageHero>
      <ListingResults
        basePath="/rent"
        params={params}
        transactions={["RENT", "FULL_DEPOSIT"]}
        aside={<FilterPanel basePath="/rent" params={params} priceLabel={type === "full" ? "مبلغ رهن (میلیون تومان)" : "اجاره‌ی ماهانه (میلیون تومان)"} />}
      />
    </>
  );
}
