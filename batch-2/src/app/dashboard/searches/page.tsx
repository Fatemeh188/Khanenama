import { EmptyBlock } from "@/components/ui/EmptyBlock";
import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { DeleteSavedSearch } from "@/components/dashboard/DeleteSavedSearch";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getSavedSearchService } from "@/modules/saved-search/container";
import { filtersToHref } from "@/modules/saved-search/filters";
import { MAX_SAVED_SEARCHES } from "@/modules/saved-search/service";
import { formatJalali } from "@/lib/date/jalali";
import { formatNumber } from "@/lib/format/number";

export const metadata: Metadata = { title: "جست‌وجوهای ذخیره‌شده" };

export default async function SavedSearchesPage() {
  const user = (await getCurrentUser())!;
  const items = await (await getSavedSearchService()).list(user);
  return (
    <>
      <h1 className="text-2xl font-extrabold">جست‌وجوهای ذخیره‌شده</h1>
      <p className="text-xs leading-6 text-ink-500">با انتشار آگهی تازه‌ی مطابق هر جست‌وجو، یک اعلان می‌گیرید (بررسی روزانه). حداکثر {formatNumber(MAX_SAVED_SEARCHES, 0)} مورد.</p>
      {items.length === 0 ? <EmptyBlock kind="search" title="جست‌وجوی ذخیره‌شده‌ای ندارید" hint="در صفحه‌ی خرید یا اجاره فیلتر بزنید و «ذخیره‌ی جست‌وجو» را بزنید تا با آگهی تازه خبر بگیرید." action={{ href: "/buy", label: "شروع جست‌وجو" }} /> : (
        <ul className="flex flex-col gap-3">
          {items.map((s) => (
            <li key={s.id}>
              <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-extrabold">{s.name}</p>
                  <p className="text-xs text-ink-500">ذخیره: <time dateTime={s.createdAt.toISOString()}>{formatJalali(s.createdAt)}</time></p>
                </div>
                <div className="flex items-center gap-3">
                  <Link href={filtersToHref(s.basePath, s.filters)} className="text-sm font-semibold underline">مشاهده‌ی نتایج</Link>
                  <DeleteSavedSearch id={s.id} />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
