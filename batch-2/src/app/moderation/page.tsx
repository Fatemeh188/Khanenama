import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getPropertyService, isLiveData } from "@/modules/property/container";
import { can } from "@/modules/rbac/permissions";
import { formatJalali } from "@/lib/date/jalali";
import { formatNumber } from "@/lib/format/number";
import { TRANSACTION_LABEL } from "@/data/demo/types";

export const metadata: Metadata = { title: "صف آگهی‌ها" };

export default async function ModerationQueuePage() {
  const user = (await getCurrentUser())!;
  if (!can(user, "property:moderate")) redirect("/moderation/reports");
  const items = isLiveData() ? await (await getPropertyService()).listForModeration(user) : [];
  return (
    <>
      <h1 className="text-2xl font-extrabold">آگهی‌های در انتظار بررسی ({formatNumber(items.length, 0)})</h1>
      {!isLiveData() ? <Card className="p-6 text-sm">این بخش به پایگاه‌داده نیاز دارد و در حالت نمایشی غیرفعال است.</Card>
        : items.length === 0 ? <Card className="p-8 text-center text-ink-800/80">صف خالی است.</Card> : (
          <ul className="flex flex-col gap-3">
            {items.map((p) => (
              <li key={p.id}>
                <Link href={`/moderation/properties/${p.id}`} className="block">
                  <Card className="flex flex-wrap items-center justify-between gap-2 p-4 hover:bg-cream-100">
                    <div><p className="font-extrabold">{p.title}</p><p className="text-sm text-ink-800/80">{TRANSACTION_LABEL[p.transaction]} · {p.neighborhood} · {formatNumber(p.area, 0)} متر · {formatNumber(p.images.length, 0)} تصویر</p></div>
                    <time dateTime={p.updatedAt.toISOString()} className="text-xs text-ink-500">ارسال: {formatJalali(p.updatedAt, { time: true })}</time>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        )}
    </>
  );
}
