import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Rating } from "@/components/ui/Rating";
import { VerifiedBadge } from "@/components/agent/AgentCard";
import { PropertyCard } from "@/components/property/PropertyCard";
import { DemoNotice } from "@/components/listing/DemoNotice";
import { getAgent } from "@/data/demo/agents";
import type { DemoAgent, DemoProperty } from "@/data/demo/types";
import { isLiveData, getPropertyService } from "@/modules/property/container";
import { toListing } from "@/modules/property/listing-map";
import { getAgentService } from "@/modules/moderation-container";
import { toDemoAgent } from "@/modules/agent/public";
import { ReviewForm } from "@/components/agent/ReviewForm";
import { HideReviewButton } from "@/components/agent/HideReviewButton";
import { getAgentReviewService } from "@/modules/agent-review/container";
import { MIN_FOR_AVERAGE } from "@/modules/agent-review/service";
import { getCurrentUser } from "@/modules/auth/current-user";
import { can } from "@/modules/rbac/permissions";
import { formatJalali } from "@/lib/date/jalali";
import { DEMO_PROPERTIES } from "@/data/demo/properties";
import { formatNumber } from "@/lib/format/number";

type Props = { params: Promise<{ id: string }> };
const SERVICE_LABEL = { sale: "خرید و فروش", rent: "اجاره و رهن", invest: "مشاوره سرمایه‌گذاری" } as const;

export const dynamic = "force-dynamic";

async function loadAgent(id: string): Promise<{ agent: DemoAgent; listings: DemoProperty[]; live: boolean } | null> {
  if (!isLiveData()) { const a = getAgent(id); return a ? { agent: a, listings: DEMO_PROPERTIES.filter((p) => p.agentId === a.id), live: false } : null; }
  const pub = await (await getAgentService()).getPublic(id);
  if (!pub) return null;
  return { agent: toDemoAgent(pub), listings: (await (await getPropertyService()).listPublishedByOwner(pub.userId)).map(toListing), live: true };
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = (await loadAgent((await params).id))?.agent;
  return a ? { title: `${a.name} — ${a.agency}` } : { title: "مشاور پیدا نشد" };
}

export default async function AgentPage({ params }: Props) {
  const found = await loadAgent((await params).id);
  if (!found) notFound();
  const { agent: a, listings, live } = found;
  let reviews: Awaited<ReturnType<Awaited<ReturnType<typeof getAgentReviewService>>["list"]>> = [];
  let summary = { count: 0, average: null as number | null };
  let eligibility: "ok" | "login" | "self" | "no-visit" | "already" = "login";
  let isMod = false;
  if (live) {
    try {
      const rs = await getAgentReviewService();
      const viewer = await getCurrentUser();
      [reviews, summary, eligibility] = await Promise.all([rs.list(a.id), rs.summary(a.id), rs.eligibility(viewer, a.id)]);
      isMod = !!viewer && can(viewer, "agent:verify");
    } catch { /* نظرها اختیاری‌اند */ }
  }
  return (
    <Container className="flex flex-col gap-6 py-8">
      {!live && <DemoNotice>این پروفایل نمایشی است و فرد یا آژانس واقعی نیست.</DemoNotice>}
      <Card className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
        {a.photo
          ? <Image src={a.photo} alt={`تصویر ${a.name}`} width={160} height={160} priority className="h-40 w-40 shrink-0 rounded-full border-4 border-sand-300 object-cover object-top" />
          : <div aria-hidden="true" className="flex h-40 w-40 shrink-0 items-center justify-center rounded-full border-4 border-sand-300 bg-sand-300/50 text-6xl font-extrabold text-ink-700">{a.name.trim().charAt(0)}</div>}
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-extrabold">{a.name}</h1>
          <p className="text-ink-800/80">{a.agency}</p>
          <div className="flex flex-wrap items-center gap-3">{live ? (summary.average !== null && summary.count >= MIN_FOR_AVERAGE && <Rating value={summary.average} count={summary.count} />) : a.reviewCount > 0 && <Rating value={a.rating} count={a.reviewCount} />}<VerifiedBadge verified={a.verified} /></div>
          <p className="max-w-2xl leading-8 text-ink-800/90">{a.bio}</p>
          <dl className="mt-1 flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <div className="flex items-center gap-1.5"><Icon name="calendar" size={16} /><dt className="sr-only">سابقه</dt><dd>{formatNumber(a.experienceYears, 0)} سال سابقه</dd></div>
            <div className="flex items-center gap-1.5"><Icon name="home" size={16} /><dt className="sr-only">آگهی فعال</dt><dd>{formatNumber(a.activeListings, 0)} آگهی فعال</dd></div>
            <div className="flex items-center gap-1.5"><Icon name="pin" size={16} /><dt className="sr-only">محله‌ها</dt><dd>{a.neighborhoods.join("، ")}</dd></div>
          </dl>
          <p className="text-sm text-ink-500">خدمات: {a.services.map((s) => SERVICE_LABEL[s]).join(" · ")}</p>
        </div>
      </Card>

      {live ? (
        <Card id="contact" className="flex flex-col gap-2 p-6">
          <h2 className="text-lg font-extrabold">ارتباط با مشاور</h2>
          <p className="text-sm leading-7 text-ink-800/80">برای حفظ حریم خصوصی، شماره‌ی مشاور عمومی نیست. از دکمه‌ی «رزرو زمان بازدید» روی آگهی‌های او استفاده کنید.</p>
        </Card>
      ) : (
      <Card id="contact" className="flex flex-col gap-3 p-6">
        <h2 className="text-lg font-extrabold">تماس با مشاور</h2>
        <p className="text-sm leading-7 text-ink-800/80">برای حفظ حریم خصوصی، شماره‌ی تماس و ارسال پیام فقط پس از ورود به حساب کاربری در دسترس است (فاز ۳).</p>
        <ButtonLink href={`/login?next=${encodeURIComponent(`/agents/${a.id}`)}`} className="w-fit"><Icon name="phone" size={18} />ورود برای تماس</ButtonLink>
      </Card>
      )}

      {live && (
        <section aria-labelledby="agent-reviews" className="flex flex-col gap-4">
          <h2 id="agent-reviews" className="text-xl font-extrabold">نظر کاربران{summary.count > 0 && <span className="ms-2 text-sm font-normal text-ink-500">({formatNumber(summary.count, 0)})</span>}</h2>
          {summary.count > 0 && summary.count < MIN_FOR_AVERAGE && <p className="text-xs text-ink-500">میانگین امتیاز از {formatNumber(MIN_FOR_AVERAGE, 0)} نظر به بالا نمایش داده می‌شود.</p>}
          {reviews.length === 0 ? <p className="rounded-[var(--radius-card)] border border-dashed border-sand-400 bg-cream-50 p-6 text-center text-sm text-ink-800/80">هنوز نظری ثبت نشده است.</p> : (
            <ul className="flex flex-col gap-3">
              {reviews.map((r) => (
                <li key={r.id}><Card className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-bold">{r.reviewerName} <span className="ms-2 font-normal text-ink-500">{formatNumber(r.rating, 0)} از ۵</span></p><time dateTime={r.createdAt.toISOString()} className="text-xs text-ink-500">{formatJalali(r.createdAt)}</time></div>
                  {r.text && <p className="mt-2 whitespace-pre-wrap text-sm leading-7">{r.text}</p>}
                  {isMod && <div className="mt-2"><HideReviewButton id={r.id} /></div>}
                </Card></li>
              ))}
            </ul>
          )}
          {eligibility === "ok" && <Card className="p-5"><ReviewForm agentId={a.id} /></Card>}
          {eligibility === "no-visit" && <p className="text-xs leading-6 text-ink-500">ثبت نظر فقط برای کسانی ممکن است که پیش‌تر بازدیدی با این مشاور داشته و مالک آن را تأیید کرده است.</p>}
        </section>
      )}

      <section aria-labelledby="agent-listings" className="flex flex-col gap-4">
        <h2 id="agent-listings" className="text-xl font-extrabold">آگهی‌های این مشاور</h2>
        {listings.length === 0
          ? <p className="rounded-[var(--radius-card)] border border-dashed border-sand-400 bg-cream-50 p-8 text-center text-ink-800/80">این مشاور در حال حاضر آگهی منتشرشده ندارد.</p>
          : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{listings.map((p) => <PropertyCard key={p.id} property={p} />)}</div>}
      </section>
    </Container>
  );
}
