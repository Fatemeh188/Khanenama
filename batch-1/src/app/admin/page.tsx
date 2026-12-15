import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getAdminService } from "@/modules/admin/container";
import { isLiveData } from "@/modules/property/container";
import { formatNumber } from "@/lib/format/number";
import Link from "next/link";
import { loadListings } from "@/modules/property/listing-source";
import { getStatsService } from "@/modules/stats/container";

export const metadata: Metadata = { title: "نمای کلی" };

const ROLE_FA = { USER: "کاربر", OWNER: "مالک", AGENT: "مشاور", MODERATOR: "ناظر", ADMIN: "مدیر" } as const;
const STATUS_FA = { DRAFT: "پیش‌نویس", SUBMITTED: "در انتظار بررسی", NEEDS_INFO: "نیازمند اصلاح", REJECTED: "ردشده", PUBLISHED: "منتشرشده", EXPIRED: "منقضی" } as const;

function Stat({ label, value }: { label: string; value: number }) {
  return <Card className="flex flex-col gap-1 p-4"><span className="text-xs text-ink-700/80">{label}</span><span className="text-2xl font-extrabold">{formatNumber(value, 0)}</span></Card>;
}

export default async function AdminOverview() {
  const user = (await getCurrentUser())!;
  const o = await (await getAdminService()).overview(user);
  const listings = await loadListings();
  const views = await (await getStatsService()).views30For(listings.map((p) => p.id)).catch(() => ({} as Record<string, number>));
  const top = listings.map((p) => ({ p, v: views[p.id] ?? 0 })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 5);
  const totalViews = Object.values(views).reduce((a, b) => a + b, 0);
  return (
    <>
      <h1 className="text-2xl font-extrabold">نمای کلی</h1>
      {!isLiveData() && <Card className="p-4 text-sm">حالت نمایشی: داده‌ها درون‌حافظه‌اند و پایدار نیستند.</Card>}
      <section aria-labelledby="h-users" className="flex flex-col gap-3">
        <h2 id="h-users" className="font-extrabold">کاربران بر اساس نقش</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">{(Object.keys(ROLE_FA) as Array<keyof typeof ROLE_FA>).map((r) => <Stat key={r} label={ROLE_FA[r]} value={o.usersByRole[r]} />)}</div>
      </section>
      <section aria-labelledby="h-props" className="flex flex-col gap-3">
        <h2 id="h-props" className="font-extrabold">آگهی‌ها</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">{(Object.keys(STATUS_FA) as Array<keyof typeof STATUS_FA>).map((s) => <Stat key={s} label={STATUS_FA[s]} value={o.properties[s]} />)}</div>
      </section>
      <section aria-labelledby="h-queue" className="flex flex-col gap-3">
        <h2 id="h-queue" className="font-extrabold">صف‌های ناظران</h2>
        <div className="grid grid-cols-2 gap-3"><Stat label="گزارش‌های باز" value={o.openReports} /><Stat label="درخواست مشاور در انتظار" value={o.pendingAgents} /></div>
      </section>
      <section aria-labelledby="h-views" className="flex flex-col gap-3">
        <h2 id="h-views" className="font-extrabold">بازدید ۳۰ روز اخیر</h2>
        <div className="grid grid-cols-2 gap-3"><Stat label="کل بازدید آگهی‌ها" value={totalViews} /><Stat label="آگهی‌های منتشرشده" value={listings.length} /></div>
        {top.length === 0 ? <Card className="p-4 text-sm">هنوز بازدیدی ثبت نشده است.</Card> : (
          <Card className="p-4"><ol className="flex flex-col gap-2 text-sm">{top.map(({ p, v }) => <li key={p.id} className="flex items-center justify-between gap-3"><Link href={`/properties/${p.id}`} className="font-semibold hover:underline">{p.title}</Link><span className="shrink-0 text-ink-700/80">{formatNumber(v, 0)} بازدید</span></li>)}</ol></Card>
        )}
      </section>
    </>
  );
}
