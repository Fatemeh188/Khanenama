import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Card, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { PropertyForm, type FormValues } from "@/components/owner/PropertyForm";
import { ImageUploader } from "@/components/owner/ImageUploader";
import { OwnerActions } from "@/components/owner/OwnerActions";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getPropertyService, isLiveData, uploadsEnabled } from "@/modules/property/container";
import { STATUS_LABEL } from "@/modules/property/types";
import { getStatsService } from "@/modules/stats/container";
import { formatNumber } from "@/lib/format/number";

export const metadata: Metadata = { title: "ویرایش آگهی", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function EditPropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/properties/${encodeURIComponent(id)}/edit`);
  if (!isLiveData()) notFound();
  const r = await (await getPropertyService()).getForViewer(user, id);
  if (!r || !r.isOwner) notFound(); // ناظر می‌تواند ببیند اما ویرایش نمی‌کند؛ غیرمالک: «پیدا نشد»
  const p = r.property;
  const initial: FormValues = {
    title: p.title, description: p.description, kind: p.kind, transaction: p.transaction, neighborhood: p.neighborhood, address: p.address ?? "", videoUrl: p.videoUrl ?? "",
    area: String(p.area), bedrooms: String(p.bedrooms), floor: p.floor == null ? "" : String(p.floor), totalFloors: p.totalFloors == null ? "" : String(p.totalFloors),
    age: String(p.age), price: p.price == null ? "" : String(p.price), deposit: p.deposit == null ? "" : String(p.deposit), monthlyRent: p.monthlyRent == null ? "" : String(p.monthlyRent),
    amenities: p.amenities, lat: p.lat, lng: p.lng,
  };
  const images = [...p.images].sort((a, b) => a.sortOrder - b.sortOrder).map((i) => ({ id: i.id, url: i.url }));
  const stats = p.status === "PUBLISHED" ? await (await getStatsService()).ownerStats(user, p.ownerId, p.id) : null;
  const peak = stats ? Math.max(1, ...stats.last14.map((d) => d.views)) : 1;
  const canSubmit = p.status === "DRAFT" || p.status === "NEEDS_INFO" || p.status === "REJECTED";
  return (
    <Container className="flex max-w-3xl flex-col gap-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">ویرایش آگهی</h1>
        <div className="flex items-center gap-3"><Badge tone="neutral">{STATUS_LABEL[p.status]}</Badge><Link href={`/properties/${p.id}`} className="text-sm font-semibold underline">پیش‌نمایش</Link></div>
      </div>
      {p.moderationNote && <p role="status" className="rounded-[var(--radius-control)] border border-gold-500/40 bg-gold-500/10 p-3 text-sm"><b>پیام ناظر:</b> {p.moderationNote}</p>}
      {p.status === "PUBLISHED" && <p className="rounded-[var(--radius-control)] bg-cream-100 p-3 text-sm">با ذخیره‌ی تغییرات، آگهی دوباره برای بررسی ناظر ارسال می‌شود.</p>}
      {stats && (
        <Card className="p-6">
          <CardTitle>بازدید آگهی</CardTitle>
          <p className="my-3 text-sm text-ink-800/80">۷ روز اخیر: {formatNumber(stats.views7, 0)} · ۳۰ روز اخیر: {formatNumber(stats.views30, 0)} · کل: {formatNumber(stats.total, 0)}</p>
          <div role="img" aria-label="نمودار بازدید ۱۴ روز اخیر" className="flex h-16 items-end gap-1">
            {stats.last14.map((d) => <div key={d.day} title={`${d.day}: ${d.views}`} className="flex-1 rounded-t bg-brown-700/70" style={{ height: `${Math.max(4, (d.views / peak) * 100)}%` }} />)}
          </div>
          <p className="mt-2 text-xs text-ink-700/70">بازدید خودِ شما و خزنده‌ها شمرده نمی‌شود.</p>
        </Card>
      )}
      <Card className="p-6"><CardTitle>تصاویر</CardTitle><div className="mt-4"><ImageUploader propertyId={p.id} images={images} enabled={uploadsEnabled()} /></div></Card>
      <Card className="p-6"><PropertyForm propertyId={p.id} initial={initial} /></Card>
      <Card className="p-6"><CardTitle>انتشار</CardTitle><p className="my-3 text-sm leading-7 text-ink-800/80">پس از ارسال، ناظر آگهی را بررسی می‌کند. حداقل یک تصویر لازم است.</p><OwnerActions propertyId={p.id} canSubmit={canSubmit} /></Card>
    </Container>
  );
}
