import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { LineChart } from "@/components/charts/LineChart";
import { BarChart } from "@/components/charts/BarChart";
import { isLiveData } from "@/modules/property/container";
import { loadPricedListings } from "@/modules/pricing/source";
import { summarizeMarket, MIN_BUCKET } from "@/modules/pricing/market";
import { RANGE_MONTHS } from "@/data/demo/market";
import { DemoNotice } from "@/components/listing/DemoNotice";
import { DEMO_CURRENT_PRICE_PER_M2, DEMO_HOT_NEIGHBORHOODS, DEMO_REGION_BARS, RANGE_LABEL, demoPriceSeries, demoYearGrowthPercent, type MarketRange } from "@/data/demo/market";
import { formatNumber, formatPercent, formatTomanShort } from "@/lib/format/number";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "تحلیل بازار مسکن", description: "روند قیمت و مقایسه‌ی مناطق تهران" };
type Params = Promise<Record<string, string | string[] | undefined>>;

export const dynamic = "force-dynamic";

export default async function MarketPage({ searchParams }: { searchParams: Params }) {
  const raw = (await searchParams).range;
  const range: MarketRange = typeof raw === "string" && raw in RANGE_LABEL ? (raw as MarketRange) : "1y";
  const live = isLiveData();
  const real = live ? summarizeMarket(await loadPricedListings(), new Date(), RANGE_MONTHS[range]) : null;
  const series = real ? real.series : demoPriceSeries(range);
  const growth = demoYearGrowthPercent();

  return (
    <>
      <PageHero title="تحلیل بازار مسکن" subtitle="بررسی روند قیمت، مقایسه‌ی مناطق و مشاهده‌ی تغییرات" />
      <Container className="flex flex-col gap-6 py-8">
        {live ? (
          <p className="rounded-[var(--radius-control)] bg-cream-100 px-4 py-3 text-xs leading-6 text-ink-800/80">
            آمار این صفحه فقط از «قیمت درخواستی آگهی‌های فروش ثبت‌شده در خانه‌نما» محاسبه می‌شود، نه قیمت نهایی معامله و نه آمار کل بازار. هر ماه یا گروهی که کمتر از {formatNumber(MIN_BUCKET, 0)} آگهی دارد نمایش داده نمی‌شود. آگهی‌های حذف یا منقضی‌شده در آمار گذشته نیستند.
          </p>
        ) : (
          <DemoNotice>تمام اعداد و نمودارهای این صفحه ساختگی‌اند و فقط برای نمایش طراحی هستند؛ آمار واقعی بازار نیستند. با اتصال پایگاه‌داده و ثبت آگهی، آمار واقعی جایگزین می‌شود.</DemoNotice>
        )}

        <nav aria-label="بازه‌ی زمانی" className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-ink-800">بازه‌ی زمانی:</span>
          {(Object.keys(RANGE_LABEL) as MarketRange[]).map((r) => (
            <Link key={r} href={r === "1y" ? "/market" : `/market?range=${r}`} aria-current={range === r ? "true" : undefined}
              className={cn("rounded-full px-4 py-2 text-sm font-semibold", range === r ? "bg-brown-700 text-on-brand" : "border border-sand-300 bg-cream-50 hover:bg-cream-200")}>{RANGE_LABEL[r]}</Link>
          ))}
        </nav>

        <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <Card className="p-6 lg:order-1">
            <h2 className="mb-2 font-extrabold">روند تغییرات میانگین قیمت در تهران</h2>
            {live && series.length < 2
              ? <p className="rounded-[var(--radius-control)] bg-cream-100 p-6 text-center text-sm text-ink-800/80">داده‌ی کافی برای رسم روند نیست (دست‌کم دو ماه با {formatNumber(MIN_BUCKET, 0)} آگهی لازم است).</p>
              : <LineChart points={series} ariaLabel={`نمودار روند میانه‌ی قیمت هر متر مربع در تهران، ${RANGE_LABEL[range]}${live ? "" : " (داده‌ی نمایشی)"}`} />}
          </Card>
          <Card className="p-6 lg:order-2">
            <h2 className="flex items-center gap-2 font-extrabold"><Icon name="home" size={18} />{live ? "میانه‌ی قیمت هر متر مربع (آگهی‌های فروش)" : "میانگین قیمت هر متر مربع در تهران"}</h2>
            {real ? (
              <>
                <p className="mt-5 text-3xl font-extrabold">{real.cityMedianPpm2 ? formatNumber(real.cityMedianPpm2, 0) : "—"}</p>
                <p className="text-sm text-ink-500">{real.cityMedianPpm2 ? `تومان · از ${formatNumber(real.saleCount, 0)} آگهی` : "داده‌ی کافی نیست"}</p>
                <p className="mt-4 text-sm font-bold">{real.growthPercent === null ? "برای محاسبه‌ی تغییر، داده‌ی کافی نیست" : `${real.growthPercent >= 0 ? "▲" : "▼"} ${formatPercent(Math.abs(real.growthPercent))} نسبت به نیمه‌ی قبلی بازه`}</p>
              </>
            ) : (
              <>
                <p className="mt-5 text-3xl font-extrabold">{formatNumber(DEMO_CURRENT_PRICE_PER_M2, 0)}</p>
                <p className="text-sm text-ink-500">تومان</p>
                <p className="mt-4 text-sm font-bold text-success-600">▲ {formatPercent(growth, 0)} نسبت به سال گذشته</p>
              </>
            )}
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-6">
            <h2 className="mb-2 font-extrabold">مقایسه‌ی قیمت مناطق تهران</h2>
            {real ? (
              real.districts.length === 0
                ? <p className="rounded-[var(--radius-control)] bg-cream-100 p-4 text-sm text-ink-800/80">برای مقایسه‌ی مناطق، در هر نیمه‌ی بازه دست‌کم {formatNumber(MIN_BUCKET, 0)} آگهی در همان منطقه لازم است.</p>
                : <BarChart legend={["نیمه‌ی قبلی", "نیمه‌ی اخیر"]} data={real.districts.map((d) => ({ label: `منطقه ${formatNumber(d.district, 0)}`, lastYear: d.previous, thisYear: d.current }))} ariaLabel="مقایسه‌ی میانه‌ی قیمت هر متر در مناطق، نیمه‌ی قبلی و اخیر بازه" />
            ) : <BarChart data={DEMO_REGION_BARS} ariaLabel="مقایسه‌ی میانگین قیمت هر متر در مناطق تهران، امسال و سال گذشته (داده‌ی نمایشی)" />}
          </Card>
          {!real && (
          <Card className="p-6">
            <h2 className="mb-3 font-extrabold">نقشه‌ی قیمت مناطق تهران</h2>
            <div className="relative overflow-hidden rounded-[var(--radius-control)]">
              <Image src="/demo/misc/map-market.jpg" alt="پیش‌نمایش نقشه‌ی قیمت (نمونه)" width={800} height={700} className="h-56 w-full object-cover" />
              <span className="absolute inset-x-2 bottom-2 rounded-lg bg-cream-50/95 px-3 py-2 text-center text-xs font-semibold">نقشه‌ی تعاملی قیمت در فاز ۶ فعال می‌شود</span>
            </div>
          </Card>
          )}
          <Card className="p-6">
            <h2 className="mb-3 font-extrabold">{real ? "محله‌های با بیشترین آگهی" : "مناطق پرطرفدار"}</h2>
            {real && real.neighborhoods.length === 0 && <p className="text-sm text-ink-800/80">هنوز آگهی فروشی ثبت نشده است.</p>}
            <ol className="flex flex-col gap-3">
              {real ? real.neighborhoods.slice(0, 5).map((n, i) => (
                <li key={n.name} className="flex items-center justify-between gap-3 border-b border-sand-300/50 pb-2 text-sm last:border-0">
                  <span className="flex items-center gap-2"><span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-sand-300/60 font-bold">{formatNumber(i + 1, 0)}</span><Link href={`/neighborhoods/${encodeURIComponent(n.name)}`} className="font-bold underline">{n.name}</Link></span>
                  <span className="text-ink-800/80">{formatNumber(n.count, 0)} آگهی · {n.medianPrice ? `میانه: ${formatTomanShort(n.medianPrice)}` : "داده‌ی کم"}</span>
                </li>
              )) : DEMO_HOT_NEIGHBORHOODS.map((n, i) => (
                <li key={n.name} className="flex items-center justify-between gap-3 border-b border-sand-300/50 pb-2 text-sm last:border-0">
                  <span className="flex items-center gap-2"><span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-sand-300/60 font-bold">{formatNumber(i + 1, 0)}</span><span className="font-bold">{n.name}</span></span>
                  <span className="text-ink-800/80">متوسط: {formatTomanShort(n.avgPrice)}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </Container>
    </>
  );
}
