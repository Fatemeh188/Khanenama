import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Card, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import Link from "next/link";
import { VerifyToggle } from "@/components/moderation/VerifyToggle";
import { getVerificationStore } from "@/modules/verification/container";
import { DecisionForm } from "@/components/moderation/DecisionForm";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getPropertyService, isLiveData } from "@/modules/property/container";
import { STATUS_LABEL } from "@/modules/property/types";
import { can } from "@/modules/rbac/permissions";
import { AMENITY_LABEL, KIND_LABEL, TRANSACTION_LABEL } from "@/data/demo/types";
import { formatNumber, formatTomanShort } from "@/lib/format/number";

export const metadata: Metadata = { title: "بررسی آگهی" };

export default async function ModerateOnePage({ params }: { params: Promise<{ id: string }> }) {
  const user = (await getCurrentUser())!;
  if (!isLiveData() || !can(user, "property:moderate")) notFound();
  const r = await (await getPropertyService()).getForViewer(user, (await params).id);
  if (!r) notFound();
  const p = r.property;
  const pending = p.status === "SUBMITTED";
  const dups = await (await getPropertyService()).duplicateSuspects(user, p.id).catch(() => []);
  const verified = p.status === "PUBLISHED" && (await (await getVerificationStore()).verifiedAmong([p.id])).has(p.id);
  const images = [...p.images].sort((a, b) => a.sortOrder - b.sortOrder);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-extrabold">{p.title}</h1><Badge tone="neutral">{STATUS_LABEL[p.status]}</Badge></div>
        <Card className="p-5">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-ink-500">معامله / نوع</dt><dd className="font-bold">{TRANSACTION_LABEL[p.transaction]} · {KIND_LABEL[p.kind]}</dd></div>
            <div><dt className="text-ink-500">محله / منطقه</dt><dd className="font-bold">{p.neighborhood} · منطقه {formatNumber(p.district, 0)}</dd></div>
            <div><dt className="text-ink-500">متراژ · اتاق · سن بنا</dt><dd className="font-bold">{formatNumber(p.area, 0)} متر · {formatNumber(p.bedrooms, 0)} · {formatNumber(p.age, 0)} سال</dd></div>
            <div><dt className="text-ink-500">مبلغ</dt><dd className="font-bold">{p.price ? `قیمت: ${formatTomanShort(p.price)}` : ""}{p.deposit ? ` رهن/ودیعه: ${formatTomanShort(p.deposit)}` : ""}{p.monthlyRent ? ` اجاره: ${formatTomanShort(p.monthlyRent)}` : ""}</dd></div>
            <div className="sm:col-span-2"><dt className="text-ink-500">آدرس (خصوصی — فقط ناظر)</dt><dd className="font-bold">{p.address ?? "ثبت نشده"}</dd></div>
            <div className="sm:col-span-2"><dt className="text-ink-500">امکانات</dt><dd>{p.amenities.map((a) => AMENITY_LABEL[a]).join("، ") || "—"}</dd></div>
          </dl>
          <p className="mt-4 whitespace-pre-line text-sm leading-7">{p.description}</p>
        </Card>
        <Card className="p-5"><CardTitle>تصاویر ({formatNumber(images.length, 0)})</CardTitle>
          {images.length === 0 ? <p className="mt-3 text-sm text-danger-600">تصویری ندارد.</p> : (
            <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{images.map((i, n) => <li key={i.id} className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-control)] border border-sand-300"><Image src={i.url} alt={`تصویر ${n + 1}`} fill sizes="30vw" className="object-cover" /></li>)}</ul>
          )}
        </Card>
        {dups.length > 0 && (
          <Card className="border-amber-400 p-5">
            <CardTitle>احتمال آگهی تکراری ({formatNumber(dups.length, 0)})</CardTitle>
            <p className="mt-2 text-xs text-ink-500">مشخصات و مبلغ نزدیک (±۴٪) به این آگهی‌های منتشرشده است؛ فقط راهنماست.</p>
            <ul className="mt-3 flex flex-col gap-1 text-sm">{dups.map((d) => <li key={d.id}><Link href={`/properties/${d.id}`} className="underline">{d.title}</Link>{d.sameOwner && <span className="ms-2 text-xs text-ink-500">(همین مالک)</span>}</li>)}</ul>
          </Card>
        )}
      </div>
      <aside>
        <Card className="sticky top-4 p-5">
          <CardTitle>تصمیم ناظر</CardTitle>
          {p.moderationNote && <p className="mt-3 rounded bg-cream-100 p-2 text-xs">یادداشت قبلی: {p.moderationNote}</p>}
          {pending ? (
            <div className="mt-4">
              <DecisionForm endpoint={`/api/moderation/properties/${p.id}`} redirectTo="/moderation" options={[
                { value: "approve", label: "تأیید و انتشار", variant: "primary" },
                { value: "needs-info", label: "درخواست اصلاح", needsNote: true },
                { value: "reject", label: "رد", needsNote: true, variant: "ghost" },
              ]} />
            </div>
          ) : p.status === "PUBLISHED" ? <div className="mt-4"><p className="mb-2 text-xs text-ink-500">نشان فقط پس از بررسی مدارک/تماس با مالک داده شود و با هر ویرایش مالک برداشته می‌شود.</p><VerifyToggle propertyId={p.id} verified={verified} /></div> : <p className="mt-3 text-sm text-ink-800/80">این آگهی در انتظار بررسی نیست؛ تصمیم‌گیری ممکن نیست.</p>}
        </Card>
      </aside>
    </div>
  );
}
