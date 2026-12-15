import { EmptyBlock } from "@/components/ui/EmptyBlock";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getPropertyService, isLiveData } from "@/modules/property/container";
import { STATUS_LABEL } from "@/modules/property/types";
import { priceLabel } from "@/components/property/PropertyCard";
import { toListing } from "@/modules/property/listing-map";
import { canRenewPublished, daysLeft } from "@/modules/property/lifecycle";
import { getStatsService } from "@/modules/stats/container";
import { OwnerPropertyActions } from "@/components/owner/OwnerPropertyActions";
import { formatNumber } from "@/lib/format/number";

export const metadata: Metadata = { title: "آگهی‌های من", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function MyPropertiesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/properties");
  const svc = isLiveData() ? await getPropertyService() : null;
  const items = svc ? await svc.listMine(user) : [];
  const ids = items.map((p) => p.id);
  // آمار فقط برای آگهی‌های خود کاربر (listMine)؛ فقط شمارنده، بدون هویت بازدیدکننده
  const [views, favs] = svc && ids.length ? await Promise.all([(await getStatsService()).views30For(ids), svc.favoriteCounts(user, ids)]) : [{}, {}] as [Record<string, number>, Record<string, number>];
  const now = new Date();
  return (
    <Container className="flex flex-col gap-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">آگهی‌های من</h1>
        <ButtonLink href="/properties/new">ثبت آگهی جدید</ButtonLink>
      </div>
      {!isLiveData() ? <Card className="p-6 text-sm">این بخش به پایگاه‌داده نیاز دارد و در حالت نمایشی غیرفعال است.</Card>
        : items.length === 0 ? <EmptyBlock kind="home" title="هنوز آگهی‌ای ثبت نکرده‌اید" hint="ثبت آگهی چند دقیقه طول می‌کشد و پس از بررسی ناظر منتشر می‌شود." action={{ href: "/properties/new", label: "ثبت اولین آگهی" }} />
        : (
          <ul className="flex flex-col gap-3">
            {items.map((p) => {
              const l = toListing(p);
              return (
                <li key={p.id}>
                  <Card className="flex flex-wrap items-center gap-4 p-4">
                    <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-[var(--radius-control)] bg-sand-300/50">{l.images[0] && <Image src={l.images[0]} alt="" fill sizes="112px" className="object-cover" />}</div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-extrabold">{p.title}</p>
                      <p className="text-sm text-ink-800/80">{p.neighborhood} · {priceLabel(l)}</p>
                      {p.moderationNote && <p className="mt-1 text-xs text-danger-600">پیام ناظر: {p.moderationNote}</p>}
                      {p.status === "PUBLISHED" && p.publishedAt && (
                        <p className="mt-1 text-xs text-ink-700/80">
                          بازدید ۳۰ روز اخیر: {formatNumber(views[p.id] ?? 0, 0)} · علاقه‌مند: {formatNumber(favs[p.id] ?? 0, 0)} · {formatNumber(Math.max(daysLeft(p.publishedAt, now), 0), 0)} روز تا انقضا
                        </p>
                      )}
                    </div>
                    <Badge tone={p.status === "PUBLISHED" ? "sale" : "neutral"}>{STATUS_LABEL[p.status]}</Badge>
                    <OwnerPropertyActions id={p.id} canRenew={p.status === "EXPIRED" || (p.status === "PUBLISHED" && !!p.publishedAt && canRenewPublished(p.publishedAt, now))} renewLabel={p.status === "EXPIRED" ? "تمدید (ارسال برای بررسی)" : "تمدید آگهی"} />
                    <div className="flex gap-3 text-sm font-semibold">
                      <Link href={`/properties/${p.id}/edit`} className="underline">ویرایش</Link>
                      <Link href={`/properties/${p.id}`} className="underline">مشاهده</Link>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
    </Container>
  );
}
