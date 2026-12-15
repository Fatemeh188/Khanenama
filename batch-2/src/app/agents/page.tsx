import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHero } from "@/components/ui/PageHero";
import { Card, DarkCard } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { Rating } from "@/components/ui/Rating";
import { AgentCard } from "@/components/agent/AgentCard";
import { DemoNotice } from "@/components/listing/DemoNotice";
import { EmptyState } from "@/components/listing/EmptyState";
import { NEIGHBORHOODS } from "@/data/demo/properties";
import { DEMO_AGENTS, TOP_AGENT } from "@/data/demo/agents";
import { isLiveData } from "@/modules/property/container";
import { getAgentService } from "@/modules/moderation-container";
import { toDemoAgent } from "@/modules/agent/public";
import { AGENT_SORT_LABEL, parseAgentParams, queryAgents, type AgentSort } from "@/lib/agent-query";
import { buildQuery } from "@/lib/listing-query";
import { formatNumber, formatRating } from "@/lib/format/number";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "مشاوران املاک", description: "فهرست مشاوران املاک خانه‌نما" };
type Params = Promise<Record<string, string | string[] | undefined>>;
const field = "h-10 w-full rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 px-3 text-sm focus:border-brown-500";
const val = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export const dynamic = "force-dynamic";

export default async function AgentsPage({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const f = parseAgentParams(params);
  const live = isLiveData();
  const ALL = live ? (await (await getAgentService()).listPublic()).map(toDemoAgent) : DEMO_AGENTS;
  const agents = queryAgents(ALL, f);
  const services = ([] as string[]).concat(params.service ?? []);
  const verified = ALL.filter((a) => a.verified);
  const avg = ALL.length ? ALL.reduce((s, a) => s + a.rating, 0) / ALL.length : 0;
  const maxExp = ALL.length ? Math.max(...ALL.map((a) => a.experienceYears)) : 0;

  return (
    <>
      <PageHero title="مشاوران املاک" subtitle="با بهترین مشاوران، مطمئن‌تر انتخاب کنید" />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[17rem_1fr_17rem]">
        <aside>
          <Card className="overflow-hidden">
            <h2 className="flex items-center gap-2 border-b border-sand-300/60 bg-cream-200/60 px-5 py-4 text-base font-extrabold"><Icon name="filter" size={20} />فیلتر جستجو</h2>
            <form action="/agents" method="get" className="flex flex-col gap-4 p-5">
              {params.sort && <input type="hidden" name="sort" value={val(params.sort)} />}
              <label className="flex flex-col gap-1.5 text-sm font-bold">محدوده فعالیت
                <select name="neighborhood" defaultValue={val(params.neighborhood)} className={field}><option value="">همه مناطق تهران</option>{NEIGHBORHOODS.map((n) => <option key={n} value={n}>{n}</option>)}</select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-bold">امتیاز کاربران
                <select name="rating" defaultValue={val(params.rating)} className={field}><option value="">همه امتیازها</option><option value="4.5">۴٫۵ به بالا</option><option value="4.8">۴٫۸ به بالا</option></select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-bold">سابقه فعالیت
                <select name="experience" defaultValue={val(params.experience)} className={field}><option value="">همه سابقه‌ها</option><option value="5">۵ سال به بالا</option><option value="10">۱۰ سال به بالا</option></select>
              </label>
              <fieldset><legend className="mb-2 text-sm font-bold">نوع خدمات</legend>
                {([["sale", "خرید و فروش"], ["rent", "اجاره"], ["invest", "مشاوره سرمایه‌گذاری"]] as const).map(([v, l]) => (
                  <label key={v} className="flex cursor-pointer items-center gap-2 py-1 text-sm"><input type="checkbox" name="service" value={v} defaultChecked={services.includes(v)} className="h-4 w-4 accent-brown-700" />{l}</label>
                ))}
              </fieldset>
              <button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-brown-700 text-sm font-semibold text-on-brand hover:bg-brown-800"><Icon name="search" size={18} />جستجو</button>
              <Link href="/agents" className="text-center text-sm text-ink-500 underline">حذف فیلترها</Link>
            </form>
          </Card>
        </aside>

        <section aria-label="فهرست مشاوران" className="flex min-w-0 flex-col gap-4">
          {!live && <DemoNotice>مشاوران، امتیازها و آمار این صفحه نمایشی‌اند و واقعی نیستند.</DemoNotice>}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-sand-300/60 bg-cream-50 p-3">
            <p className="text-sm font-bold">تعداد مشاوران یافت‌شده: {formatNumber(agents.length, 0)} نفر</p>
            <div className="flex flex-wrap items-center gap-1.5 text-sm">
              <span className="text-ink-500">مرتب‌سازی:</span>
              {(Object.keys(AGENT_SORT_LABEL) as AgentSort[]).map((k) => (
                <Link key={k} href={`/agents${buildQuery(params, { sort: k === "rating" ? undefined : k })}`} aria-current={f.sort === k ? "true" : undefined}
                  className={cn("rounded-full px-3 py-1.5 font-semibold", f.sort === k ? "bg-brown-700 text-on-brand" : "text-ink-800 hover:bg-cream-200")}>{AGENT_SORT_LABEL[k]}</Link>
              ))}
            </div>
          </div>
          {agents.length === 0 ? <EmptyState title="مشاوری پیدا نشد" resetHref="/agents" /> : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{agents.map((a) => <AgentCard key={a.id} agent={a} />)}</div>
          )}
        </section>

        <aside className="flex flex-col gap-4">
          {live ? (
            <Link href="/agent" className="rounded-[var(--radius-card)] bg-gradient-to-l from-sand-300 to-cream-200 p-5 shadow-[var(--shadow-card)]">
              <h2 className="font-extrabold">مشاور حرفه‌ای شو!</h2>
              <p className="mt-1 text-sm leading-7 text-ink-800/80">درخواست خود را ثبت کنید. پس از بررسی ناظر، پروفایل شما اینجا نمایش داده می‌شود.</p>
              <p className="mt-2 text-xs text-ink-500">فقط مشاوران تأییدشده در این فهرست‌اند.</p>
            </Link>
          ) : (
            <>
          <DarkCard className="p-5 text-center">
            <h2 className="text-start font-extrabold">★ مشاور برتر ماه</h2>
            <Image src={TOP_AGENT.photo} alt={TOP_AGENT.name} width={112} height={112} className="mx-auto mt-4 h-28 w-28 rounded-full border-4 border-gold-500/60 object-cover object-top" />
            <p className="mt-3 text-lg font-extrabold">{TOP_AGENT.name}</p>
            <p className="text-sm text-on-brand-2">{TOP_AGENT.agency}</p>
            <p className="mt-1 text-sm">★ {formatRating(TOP_AGENT.rating)} ({formatNumber(TOP_AGENT.reviewCount, 0)} نظر)</p>
            <Link href={`/agents/${TOP_AGENT.id}`} className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[var(--radius-control)] bg-cream-100 text-sm font-semibold text-ink-800">مشاهده پروفایل <Icon name="arrowLeft" size={16} /></Link>
          </DarkCard>
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-extrabold"><Icon name="chart" size={18} />آمار کلی مشاوران</h2>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-center text-sm">
              <div><dd className="text-xl font-extrabold">{formatNumber(DEMO_AGENTS.length, 0)}</dd><dt className="text-ink-500">مشاور (نمایشی)</dt></div>
              <div><dd className="text-xl font-extrabold">{formatRating(avg)}</dd><dt className="text-ink-500">میانگین امتیاز</dt></div>
              <div><dd className="text-xl font-extrabold">{formatNumber(verified.length, 0)}</dd><dt className="text-ink-500">تأییدشده</dt></div>
              <div><dd className="text-xl font-extrabold">{formatNumber(maxExp, 0)}+</dd><dt className="text-ink-500">سال بیشترین تجربه</dt></div>
            </dl>
          </Card>
          <Link href="/contact" className="rounded-[var(--radius-card)] bg-gradient-to-l from-sand-300 to-cream-200 p-5 shadow-[var(--shadow-card)]">
            <h2 className="font-extrabold">مشاور حرفه‌ای شو!</h2>
            <p className="mt-1 text-sm text-ink-800/80">به تیم مشاوران خانه‌نما بپیوندید.</p>
          </Link>
            </>
          )}
        </aside>
      </div>
    </>
  );
}
