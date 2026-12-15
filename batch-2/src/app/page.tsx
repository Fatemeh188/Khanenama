import Image from "next/image";
import Link from "next/link";
import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Container";
import { Card, DarkCard } from "@/components/ui/Card";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Badge } from "@/components/ui/Badge";
import { HomeHero } from "@/components/home/HomeHero";
import { PropertyCard } from "@/components/property/PropertyCard";
import { LineChart } from "@/components/charts/LineChart";
import { DemoNotice } from "@/components/listing/DemoNotice";
import { isLiveData } from "@/modules/property/container";
import { loadFavoriteState, loadListings } from "@/modules/property/listing-source";
import { TOP_AGENT } from "@/data/demo/agents";
import { DEMO_CURRENT_PRICE_PER_M2, demoPriceSeries, demoYearGrowthPercent } from "@/data/demo/market";
import { formatNumber, formatPercent, formatRating } from "@/lib/format/number";

const FEATURES: Array<{ icon: IconName; title: string; text: string }> = [
  { icon: "calendar", title: "رزرو زمان بازدید", text: "زمان بازدید را آنلاین و بدون هماهنگی‌های طولانی رزرو کنید." },
  { icon: "chart", title: "بررسی قیمت ملک", text: "قیمت ملک را با آگهی‌های مشابه مقایسه کنید." },
  { icon: "shield", title: "امنیت و شفافیت", text: "آگهی‌ها پیش از انتشار توسط ناظر بررسی می‌شوند." },
  { icon: "phone", title: "پشتیبانی", text: "در مسیر خرید یا اجاره کنار شما هستیم." },
];

const STEPS: Array<{ n: string; title: string; text: string }> = [
  { n: "۱", title: "جست‌وجو کنید", text: "با فیلتر محله، قیمت و متراژ، ملک مناسب را پیدا کنید." },
  { n: "۲", title: "مقایسه و بررسی", text: "قیمت را با آگهی‌های مشابه بسنجید و چند ملک را کنار هم ببینید." },
  { n: "۳", title: "رزرو بازدید", text: "زمان بازدید را رزرو کنید یا از مالک بپرسید." },
];

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const all = await loadListings();
  const byNewest = [...all].sort((a, b) => b.publishedOrder - a.publishedOrder);
  // داده‌ی نمایشی: «ویژه»‌ها؛ آگهی واقعی: جدیدترین‌ها (ویژه‌ی واقعی وجود ندارد)
  const featured = (isLiveData() ? byNewest : byNewest.filter((p) => p.featured)).slice(0, 3);
  const fav = await loadFavoriteState();
  const series = demoPriceSeries("1y");
  const shownIds = new Set(featured.map((f) => f.id));
  const latest = byNewest.filter((p) => !shownIds.has(p.id)).slice(0, 4);
  // محله‌های پرآگهی؛ عکس هر کاشی از یکی از آگهی‌های همان محله
  const hoods = new Map<string, { count: number; image: string | undefined }>();
  for (const p of all) { const h = hoods.get(p.neighborhood) ?? { count: 0, image: undefined }; h.count++; h.image ??= p.images[0]; hoods.set(p.neighborhood, h); }
  const topHoods = [...hoods.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 6);
  return (
    <>
      <PageHero tall title="خانه بعدی‌ات را هوشمندانه پیدا کن!" subtitle="جست‌وجو، مقایسه قیمت و انتخاب مطمئن ملک در یک جا">
        <HomeHero />
      </PageHero>

      <Container className="flex flex-col gap-10 py-8">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <li key={f.title} className="flex items-start gap-3 rounded-[var(--radius-card)] border border-sand-300/60 bg-cream-50 p-4 shadow-[var(--shadow-soft)]">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sand-300/60 text-ink-700"><Icon name={f.icon} size={22} /></span>
              <div><h2 className="font-extrabold">{f.title}</h2><p className="mt-1 text-sm leading-6 text-ink-800/80">{f.text}</p></div>
            </li>
          ))}
        </ul>

        {topHoods.length > 0 && (
          <section aria-labelledby="hoods">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="hoods" className="text-xl font-extrabold">محله‌های پرطرفدار</h2>
              <Link href="/market" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-700 hover:underline">تحلیل محله‌ها <Icon name="arrowLeft" size={16} /></Link>
            </div>
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
              {topHoods.map(([name, h]) => (
                <li key={name}>
                  <Link href={`/buy?neighborhood=${encodeURIComponent(name)}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-sand-300/50 shadow-[var(--shadow-soft)]">
                    {h.image && <Image src={h.image} alt="" fill sizes="(min-width:1024px) 16vw, (min-width:768px) 33vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-110" />}
                    <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                    <span className="absolute inset-x-3 bottom-3 text-white"><span className="block text-base font-extrabold">{name}</span><span className="text-xs opacity-90">{formatNumber(h.count, 0)} آگهی</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <DemoNotice>{isLiveData() ? "مشاور برتر و آمار بازار این صفحه نمایشی‌اند و واقعی نیستند (آگهی‌ها واقعی‌اند)." : "آگهی‌ها، مشاور و آمار بازار این صفحه نمایشی‌اند و واقعی نیستند."}</DemoNotice>

        <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
          <section aria-labelledby="featured" className="min-w-0">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="featured" className="text-xl font-extrabold">آگهی‌های ویژه</h2>
              <Link href="/buy" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-700 hover:underline">مشاهده همه <Icon name="arrowLeft" size={16} /></Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{featured.length === 0 ? <p className="col-span-full rounded-[var(--radius-card)] bg-cream-100 p-6 text-sm text-ink-800/80">هنوز آگهی‌ای منتشر نشده است.</p> : featured.map((p, i) => <PropertyCard key={p.id} property={p} priority={i === 0} favorite={{ signedIn: fav.signedIn, isFavorite: fav.ids.has(p.id) }} />)}</div>
          </section>

          <aside className="flex flex-col gap-5">
            <DarkCard className="p-5 text-center">
              <h2 className="text-start font-extrabold">★ مشاور برتر ماه</h2>
              <Image src={TOP_AGENT.photo} alt={TOP_AGENT.name} width={96} height={96} className="mx-auto mt-4 h-24 w-24 rounded-full border-4 border-gold-500/60 object-cover object-top" />
              <p className="mt-3 text-lg font-extrabold">{TOP_AGENT.name}</p>
              <p className="text-sm text-on-brand-2">{TOP_AGENT.agency}</p>
              <p className="mt-1 text-sm">★ {formatRating(TOP_AGENT.rating)} ({formatNumber(TOP_AGENT.reviewCount, 0)} نظر)</p>
              <Link href={`/agents/${TOP_AGENT.id}`} className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[var(--radius-control)] bg-cream-100 text-sm font-semibold text-ink-800">مشاهده پروفایل <Icon name="arrowLeft" size={16} /></Link>
            </DarkCard>
            <Card className="p-5">
              <div className="flex items-center justify-between"><h2 className="font-extrabold">تحلیل بازار مسکن تهران</h2><Badge tone="demo">نمایشی</Badge></div>
              <p className="mt-3 text-sm text-ink-500">میانگین قیمت هر متر مربع</p>
              <p className="text-2xl font-extrabold">{formatNumber(DEMO_CURRENT_PRICE_PER_M2, 0)} <span className="text-sm font-semibold">تومان</span></p>
              <p className="text-sm font-bold text-success-600">▲ {formatPercent(demoYearGrowthPercent(), 0)} نسبت به سال گذشته</p>
              <div className="mt-2"><LineChart points={series} height={180} ariaLabel="روند نمایشی میانگین قیمت در یک سال گذشته" /></div>
              <Link href="/market" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-ink-700 hover:underline">مشاهده تحلیل کامل <Icon name="arrowLeft" size={16} /></Link>
            </Card>
          </aside>
        </div>

        {latest.length > 0 && (
          <section aria-labelledby="latest">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="latest" className="text-xl font-extrabold">تازه‌ترین آگهی‌ها</h2>
              <Link href="/buy?sort=newest" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-700 hover:underline">مشاهده همه <Icon name="arrowLeft" size={16} /></Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{latest.map((p) => <PropertyCard key={p.id} property={p} favorite={{ signedIn: fav.signedIn, isFavorite: fav.ids.has(p.id) }} />)}</div>
          </section>
        )}

        <section aria-labelledby="how">
          <h2 id="how" className="mb-4 text-xl font-extrabold">از جست‌وجو تا بازدید در سه قدم</h2>
          <ol className="grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="relative flex gap-4 rounded-[var(--radius-card)] border border-sand-300/60 bg-cream-50 p-5 shadow-[var(--shadow-soft)]">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brown-700 text-xl font-extrabold text-on-brand">{s.n}</span>
                <div><h3 className="font-extrabold">{s.title}</h3><p className="mt-1 text-sm leading-7 text-ink-800/80">{s.text}</p></div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="owner-cta" className="relative isolate overflow-hidden rounded-[var(--radius-card)] bg-brown-700 text-on-brand shadow-[var(--shadow-card)]">
          <Image src="/demo/properties/p4.jpg" alt="" fill sizes="100vw" className="-z-20 object-cover opacity-40" />
          <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-l from-brown-800 via-brown-800/85 to-brown-800/20" />
          <div className="flex flex-col items-start gap-3 p-8 sm:p-10">
            <h2 id="owner-cta" className="text-2xl font-extrabold">مالک هستید؟ آگهی‌تان را ثبت کنید</h2>
            <p className="max-w-xl text-sm leading-7 text-on-brand-2">آگهی را با عکس و مشخصات بسازید، پس از بررسی ناظر منتشر می‌شود و درخواست بازدید و پیام خریداران را در داشبورد می‌بینید.</p>
            <Link href="/properties/new" className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-control)] bg-cream-100 px-6 text-sm font-bold text-ink-800 hover:bg-cream-50"><Icon name="home" size={18} />ثبت آگهی جدید</Link>
          </div>
        </section>

        <section aria-labelledby="pc-bar" className="rounded-[var(--radius-card)] bg-gradient-to-l from-brown-800 to-brown-600 p-6 text-on-brand shadow-[var(--shadow-card)]">
          <h2 id="pc-bar" className="text-lg font-extrabold">لینک آگهی را وارد کنید و قیمت را بررسی کنید</h2>
          <form action="/price-check" method="get" className="mt-4 flex flex-col gap-3 sm:flex-row">
            <label htmlFor="home-url" className="sr-only">لینک آگهی</label>
            <input id="home-url" name="url" type="text" dir="ltr" placeholder="لینک یا شناسه‌ی آگهی خانه‌نما" className="h-12 flex-1 rounded-[var(--radius-control)] border-0 bg-cream-50 px-4 text-start text-sm text-ink-900" />
            <button type="submit" className="inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-cream-100 px-8 text-sm font-bold text-ink-800 hover:bg-cream-50"><Icon name="chart" size={18} />بررسی قیمت</button>
          </form>
        </section>
      </Container>
    </>
  );
}
