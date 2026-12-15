import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buildListingJsonLd, safeJsonLd } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { ShareLinks } from "@/components/property/ShareLinks";
import { headers } from "next/headers";
import { getCurrentUser } from "@/modules/auth/current-user";
import { PriceHistoryCard } from "@/components/property/PriceHistoryCard";
import { getVerificationStore } from "@/modules/verification/container";
import { AnswerForm, AskQuestion } from "@/components/property/QaForms";
import { getQaService } from "@/modules/qa/container";
import { getPriceHistoryStore } from "@/modules/price-history/container";
import { getStatsService } from "@/modules/stats/container";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";
import { Rating } from "@/components/ui/Rating";
import { PropertyCard, priceLabel } from "@/components/property/PropertyCard";
import { VerifiedBadge } from "@/components/agent/AgentCard";
import { DemoNotice } from "@/components/listing/DemoNotice";
import { PropertyMap } from "@/components/property/PropertyMap";
import { FavoriteButton } from "@/components/property/FavoriteButton";
import { loadFavoriteState, loadListing, loadListings } from "@/modules/property/listing-source";
import { getNeighborhood } from "@/data/neighborhoods";
import { STATUS_LABEL } from "@/modules/property/types";
import { ReportButton } from "@/components/property/ReportButton";
import { MessageOwner } from "@/components/property/MessageOwner";
import { BookVisit, type SlotDay } from "@/components/property/BookVisit";
import { generateSlots, tehranParts } from "@/modules/appointment/slots";
import { formatJalali } from "@/lib/date/jalali";
import { getAgent } from "@/data/demo/agents";
import { AMENITY_LABEL, KIND_LABEL, TRANSACTION_LABEL } from "@/data/demo/types";
import { formatArea, formatNumber, formatTomanShort } from "@/lib/format/number";

type Props = { params: Promise<{ id: string }> };

export const dynamic = "force-dynamic"; // آگهی واقعی و وضعیت علاقه‌مندی وابسته به کاربر است

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = (await loadListing((await params).id))?.item;
  if (!p) return { title: "ملک پیدا نشد" };
  const desc = `${p.title} — ${p.city}، ${p.neighborhood}`;
  return { title: p.title, description: desc, openGraph: { type: "website", title: p.title, description: desc, ...(p.images[0] ? { images: [{ url: p.images[0] }] } : {}) } };
}

export default async function PropertyPage({ params }: Props) {
  const id = (await params).id;
  const detail = await loadListing(id);
  if (!detail) notFound();
  const { item: p, live, property } = detail;
  const fav = await loadFavoriteState();
  const viewer = await getCurrentUser();
  // شمارش بازدید (فقط آگهی واقعیِ منتشرشده؛ مالک و خزنده شمرده نمی‌شوند؛ شکست آن صفحه را خراب نمی‌کند)
  if (live && property?.status === "PUBLISHED") {
    try { await (await getStatsService()).recordView({ propertyId: property.id, ownerId: property.ownerId, viewer, userAgent: (await headers()).get("user-agent") }); } catch { /* ignore */ }
  }
  // رزرو بازدید فقط برای آگهی واقعیِ منتشرشده و غیرمالک
  const canBook = live && property?.status === "PUBLISHED" && !detail.isOwner;
  const slotDays: SlotDay[] = canBook
    ? generateSlots(new Date()).map((d) => ({ label: formatJalali(d.day, { style: "weekday" }), slots: d.slots.map((x) => { const t = tehranParts(x); return { iso: x.toISOString(), label: formatNumber(t.hour, 0) + ":" + (t.minute === 0 ? "۰۰" : "۳۰") }; }) }))
    : [];
  let priceChanges: Awaited<ReturnType<Awaited<ReturnType<typeof getPriceHistoryStore>>["list"]>> = [];
  if (live && property?.status === "PUBLISHED") { try { priceChanges = await (await getPriceHistoryStore()).list(property.id, 10); } catch { /* ignore */ } }
  let verified = false;
  if (live && property?.status === "PUBLISHED") { try { verified = (await (await getVerificationStore()).verifiedAmong([property.id])).has(property.id); } catch { /* ignore */ } }
  let questions: Awaited<ReturnType<Awaited<ReturnType<typeof getQaService>>["listPublished"]>> = [];
  if (live && property?.status === "PUBLISHED") { try { questions = await (await getQaService()).listPublished(property.id); } catch { /* ignore */ } }
  const agent = p.agentId ? getAgent(p.agentId) : undefined;
  const similar = (await loadListings()).filter((x) => x.id !== p.id && x.transaction === p.transaction).slice(0, 3);
  const back = p.transaction === "SALE" ? "/buy" : "/rent";

  const rows: Array<[string, string]> = [
    ["نوع ملک", KIND_LABEL[p.kind]],
    ["نوع معامله", TRANSACTION_LABEL[p.transaction]],
    ["متراژ", formatArea(p.area)],
    ["اتاق خواب", formatNumber(p.bedrooms, 0)],
    ["طبقه", p.floor ? `${formatNumber(p.floor, 0)} از ${formatNumber(p.totalFloors ?? p.floor, 0)}` : p.totalFloors ? `${formatNumber(p.totalFloors, 0)} طبقه` : "—"],
    ["سن بنا", `${formatNumber(p.age, 0)} سال`],
    ["امکانات", p.amenities.length ? p.amenities.map((a) => AMENITY_LABEL[a]).join("، ") : "—"],
  ];

  return (
    <Container className="flex flex-col gap-6 py-8">
      <nav aria-label="مسیر صفحه" className="text-sm text-ink-500">
        <Link href="/" className="hover:text-ink-800">خانه</Link> / <Link href={back} className="hover:text-ink-800">{TRANSACTION_LABEL[p.transaction] === "فروش" ? "خرید ملک" : "اجاره ملک"}</Link> / <span className="text-ink-800">{p.title}</span>
      </nav>
      {!live && <DemoNotice>این آگهی نمایشی است و ملک واقعی نیست.</DemoNotice>}
      {live && property?.status === "PUBLISHED" && (
        <>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(buildListingJsonLd(p, siteUrl())) }} />
          <ShareLinks path={`/properties/${p.id}`} title={p.title} />
        </>
      )}
      {property && property.status !== "PUBLISHED" && (
        <div role="status" className="rounded-[var(--radius-control)] border border-gold-500/40 bg-gold-500/10 px-4 py-3 text-sm">
          <b>وضعیت آگهی: {STATUS_LABEL[property.status]}</b>
          {property.moderationNote && <span> — {property.moderationNote}</span>}
          <span className="block text-ink-800/80">این صفحه فقط برای شما (مالک) قابل مشاهده است{detail.isOwner ? <> · <Link href={`/properties/${property.id}/edit`} className="font-bold underline">ویرایش آگهی</Link></> : null}.</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="relative aspect-[16/9] overflow-hidden rounded-[var(--radius-card)] shadow-[var(--shadow-card)]">
            {p.images[0] ? <Image src={p.images[0]} alt={p.title} fill priority sizes="(min-width:1024px) 60vw, 100vw" className="object-cover" /> : <div className="absolute inset-0 bg-sand-300/50" />}
            <Badge tone={p.transaction === "SALE" ? "sale" : "rent"} className="absolute end-4 top-4">{TRANSACTION_LABEL[p.transaction]}</Badge>
            {property?.status === "PUBLISHED" || !live ? <FavoriteButton propertyId={p.id} title={p.title} initial={fav.ids.has(p.id)} signedIn={fav.signedIn} live={live} className="absolute start-4 top-4" /> : null}
          </div>
          {p.images.length > 1 && (
            <ul className="grid grid-cols-4 gap-3">
              {p.images.map((src, i) => (
                <li key={src} className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-control)]">
                  <Image src={src} alt={`${p.title} — تصویر ${formatNumber(i + 1, 0)}`} fill sizes="25vw" className="object-cover" />
                </li>
              ))}
            </ul>
          )}

          <Card className="p-6">
            <h1 className="text-2xl font-extrabold">{p.title}</h1>
            {verified && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-sand-300/60 px-3 py-1 text-xs font-semibold"><Icon name="shield" size={14} />بررسی‌شده توسط ناظر خانه‌نما</p>}
            <p className="mt-2 flex items-center gap-1.5 text-ink-800/80"><Icon name="pin" size={18} />{p.city}، {p.neighborhood}</p>
            <dl className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {rows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-sand-300/50 pb-2 text-sm"><dt className="text-ink-500">{k}</dt><dd className="font-bold">{v}</dd></div>
              ))}
            </dl>
            <h2 className="mt-6 text-base font-extrabold">توضیحات</h2>
            <p className="mt-2 leading-8 text-ink-800/90">{p.description}</p>
          </Card>

          {property?.videoUrl && live && (
            <Card className="p-6">
              <h2 className="text-base font-extrabold">ویدیوی معرفی</h2>
              <p className="mt-2 text-sm"><a href={property.videoUrl} target="_blank" rel="noopener noreferrer nofollow ugc" className="font-semibold underline">مشاهده‌ی ویدیو در {new URL(property.videoUrl).hostname.replace(/^www\./, "")}</a></p>
              <p className="mt-1 text-xs text-ink-500">پیوند به سایت بیرونی است و محتوای آن را خانه‌نما بررسی نکرده است.</p>
            </Card>
          )}

          {live && property?.status === "PUBLISHED" && (
            <Card id="qa" className="flex flex-col gap-4 p-6">
              <h2 className="text-base font-extrabold">پرسش و پاسخ</h2>
              {questions.length === 0 ? <p className="text-sm text-ink-800/80">هنوز پرسشی منتشر نشده است.</p> : (
                <ul className="flex flex-col gap-3">
                  {questions.map((q) => (
                    <li key={q.id} className="border-b border-sand-300/50 pb-3 last:border-0">
                      <p className="text-sm font-bold">{q.text}</p>
                      <p className="text-xs text-ink-500">{q.askerName}</p>
                      {q.answer ? <p className="mt-2 rounded bg-cream-100 p-2 text-sm leading-7">پاسخ مالک: {q.answer}</p> : null}
                      {viewer && viewer.id === property.ownerId && <div className="mt-2"><AnswerForm questionId={q.id} initial={q.answer ?? ""} /></div>}
                    </li>
                  ))}
                </ul>
              )}
              {(!viewer || viewer.id !== property.ownerId) && <AskQuestion propertyId={property.id} signedIn={!!viewer} loginHref={`/login?next=${encodeURIComponent(`/properties/${property.id}`)}`} />}
              <p className="text-xs text-ink-500">پرسش‌ها پیش از نمایش بررسی می‌شوند. برای موضوع خصوصی از «ارسال پیام به مالک» استفاده کنید.</p>
            </Card>
          )}

          <Card className="p-6">
            <CardTitle icon={<Icon name="pin" size={20} />}>موقعیت ملک</CardTitle>
            {(() => {
              const c = p.lat != null && p.lng != null ? { lat: p.lat, lng: p.lng, approx: live } : (() => { const n = getNeighborhood(p.neighborhood); return n ? { lat: n.lat, lng: n.lng, approx: false } : null; })();
              return (
                <>
                  <p className="mt-3 text-sm leading-7 text-ink-800/80">
                    محله: {p.neighborhood}، منطقه‌ی {formatNumber(p.district, 0)} تهران. {live ? "برای حفظ حریم خصوصی مالک، فقط محدوده‌ی تقریبی نمایش داده می‌شود؛ آدرس و مکان دقیق عمومی نیست." : "مکان روی نقشه مرکز محله است (آگهی نمایشی)."}
                  </p>
                  {c && <div className="mt-4"><PropertyMap lat={c.lat} lng={c.lng} radiusM={c.approx ? 250 : 400} label={p.neighborhood} /></div>}
                </>
              );
            })()}
          </Card>
        </div>

        <aside className="flex flex-col gap-4">
          <PriceHistoryCard changes={priceChanges} />
          <Card className="p-6">
            <p className="text-sm text-ink-500">{p.transaction === "SALE" ? "قیمت" : p.transaction === "RENT" ? "اجاره‌ی ماهانه" : "مبلغ رهن کامل"}</p>
            <p className="mt-1 text-3xl font-extrabold">{priceLabel(p)}</p>
            {p.transaction === "RENT" && p.deposit && <p className="mt-1 text-sm text-ink-800/80">ودیعه: {formatTomanShort(p.deposit)}</p>}
            {p.reviewCount > 0 && <div className="mt-2"><Rating value={p.rating} count={p.reviewCount} /></div>}
            <div className="mt-5 flex flex-col gap-2">
              {canBook
                ? <BookVisit propertyId={p.id} days={slotDays} signedIn={fav.signedIn} loginHref={`/login?next=${encodeURIComponent(`/properties/${p.id}`)}`} />
                : live
                  ? <p className="rounded-[var(--radius-control)] bg-cream-100 p-3 text-sm text-ink-800/80">{detail.isOwner ? "این آگهی متعلق به شماست." : "رزرو بازدید برای این آگهی در دسترس نیست."}</p>
                  : <ButtonLink href={`/login?next=${encodeURIComponent(`/properties/${p.id}`)}`} size="lg"><Icon name="calendar" size={18} />رزرو زمان بازدید</ButtonLink>}
              {canBook && <MessageOwner propertyId={p.id} signedIn={fav.signedIn} loginHref={`/login?next=${encodeURIComponent(`/properties/${p.id}`)}`} />}
              <ButtonLink href={`/compare?id=${p.id}`} variant="secondary"><Icon name="area" size={18} />مقایسه با ملک‌های دیگر</ButtonLink>
              <ButtonLink href={live ? `/price-check?listing=${p.id}` : "/price-check?mode=manual"} variant="soft"><Icon name="shield" size={18} />بررسی منصفانه بودن قیمت</ButtonLink>
            </div>
            {!live && <p className="mt-3 text-xs text-ink-500">رزرو بازدید فقط برای آگهی‌های واقعی فعال است.</p>}
              {canBook && <div className="mt-3"><ReportButton propertyId={p.id} signedIn={fav.signedIn} loginHref={`/login?next=${encodeURIComponent(`/properties/${p.id}`)}`} /></div>}
          </Card>
          {agent && (
            <Card className="p-5">
              <h2 className="text-sm font-extrabold text-ink-500">مشاور آگهی</h2>
              <Link href={`/agents/${agent.id}`} className="mt-3 flex items-center gap-3">
                <Image src={agent.photo} alt="" width={56} height={56} className="h-14 w-14 rounded-full object-cover object-top" />
                <span className="flex flex-col gap-1">
                  <span className="font-extrabold">{agent.name}</span>
                  <span className="text-xs text-ink-800/80">{agent.agency}</span>
                  <VerifiedBadge verified={agent.verified} />
                </span>
              </Link>
            </Card>
          )}
        </aside>
      </div>

      {similar.length > 0 && (
        <section aria-labelledby="similar" className="flex flex-col gap-4">
          <h2 id="similar" className="text-xl font-extrabold">آگهی‌های مشابه</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{similar.map((s) => <PropertyCard key={s.id} property={s} favorite={{ signedIn: fav.signedIn, isFavorite: fav.ids.has(s.id) }} />)}</div>
        </section>
      )}
    </Container>
  );
}
