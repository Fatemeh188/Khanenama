import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardTitle, DarkCard } from "@/components/ui/Card";
import { Icon, type IconName } from "@/components/ui/Icon";
import { PropertyCard } from "@/components/property/PropertyCard";
import { AppointmentList } from "@/components/dashboard/AppointmentList";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getAppointmentService, getNotificationService } from "@/modules/appointment/container";
import { getPropertyService, isLiveData } from "@/modules/property/container";
import { toListing } from "@/modules/property/listing-map";
import { DemoNotice } from "@/components/listing/DemoNotice";
import { formatJalali } from "@/lib/date/jalali";
import { formatNumber } from "@/lib/format/number";

export const metadata: Metadata = { title: "نمای کلی" };

const TIPS = [
  "قبل از بازدید، مدارک ملک و سند را از مالک بخواهید و هیچ مبلغی پیش از بازدید و بررسی سند پرداخت نکنید.",
  "قیمت را با آگهی‌های مشابه همان محله مقایسه کنید؛ ابزار «مقایسه» کمک می‌کند.",
  "برای بازدید، ساعتی را انتخاب کنید که نور روز کافی باشد تا وضعیت واقعی ملک را ببینید.",
];

export default async function DashboardHome() {
  const user = (await getCurrentUser())!;
  const live = isLiveData();
  const props = await getPropertyService();
  const [{ asRequester, asOwner }, notes, favs, mine] = await Promise.all([
    (await getAppointmentService()).listMine(user),
    (await getNotificationService()).list(user.id, 5),
    live ? props.listFavorites(user) : Promise.resolve([]),
    live ? props.listMine(user) : Promise.resolve([]),
  ]);
  const upcoming = [...asRequester, ...asOwner].filter((a) => a.canCancel).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  const pendingIncoming = asOwner.filter((a) => a.canRespond).length;
  const unread = await (await getNotificationService()).unreadCount(user.id);
  const stats: Array<{ label: string; value: number; icon: IconName; href: string }> = [
    { label: "علاقه‌مندی‌ها", value: favs.length, icon: "heart", href: "/account/favorites" },
    { label: "بازدیدهای پیش‌رو", value: upcoming.length, icon: "calendar", href: "/dashboard/appointments" },
    { label: "آگهی‌های من", value: mine.length, icon: "floors", href: "/account/properties" },
    { label: "اعلان خوانده‌نشده", value: unread, icon: "bell", href: "/dashboard/notifications" },
  ];
  const tip = TIPS[Math.floor(Date.now() / 86_400_000) % TIPS.length];

  return (
    <>
      <h1 className="text-2xl font-extrabold">{user.name ? `سلام، ${user.name}` : "خوش آمدید"} 👋</h1>
      {!live && <DemoNotice>در حالت نمایشی (بدون پایگاه‌داده) آگهی و بازدید واقعی وجود ندارد؛ این داشبورد فقط ساختار را نشان می‌دهد.</DemoNotice>}
      {pendingIncoming > 0 && (
        <p role="status" className="rounded-[var(--radius-control)] border border-gold-500/40 bg-gold-500/10 px-4 py-3 text-sm">
          {formatNumber(pendingIncoming, 0)} درخواست بازدید منتظر پاسخ شماست. <Link href="/dashboard/appointments" className="font-bold underline">مشاهده</Link>
        </p>
      )}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label}>
            <Link href={s.href} className="flex items-center gap-3 rounded-[var(--radius-card)] border border-sand-300/60 bg-cream-50 p-4 shadow-[var(--shadow-soft)] hover:bg-cream-100">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-sand-300/60 text-ink-700"><Icon name={s.icon} size={22} /></span>
              <span><span className="block text-2xl font-extrabold">{formatNumber(s.value, 0)}</span><span className="text-sm text-ink-800/80">{s.label}</span></span>
            </Link>
          </li>
        ))}
      </ul>

      <section aria-labelledby="up" className="flex flex-col gap-3">
        <div className="flex items-center justify-between"><h2 id="up" className="text-lg font-extrabold">بازدیدهای پیش‌رو</h2><Link href="/dashboard/appointments" className="text-sm font-semibold underline">همه</Link></div>
        <AppointmentList items={upcoming.slice(0, 3)} empty="بازدید پیش‌رویی ندارید." />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <section aria-labelledby="saved" className="flex min-w-0 flex-col gap-3">
          <div className="flex items-center justify-between"><h2 id="saved" className="text-lg font-extrabold">ملک‌های ذخیره‌شده</h2><Link href="/account/favorites" className="text-sm font-semibold underline">همه</Link></div>
          {favs.length === 0 ? <Card className="p-6 text-center text-sm text-ink-800/80">هنوز ملکی ذخیره نکرده‌اید.</Card>
            : <div className="grid gap-4 sm:grid-cols-2">{favs.slice(0, 2).map((p) => <PropertyCard key={p.id} property={toListing(p)} favorite={{ signedIn: true, isFavorite: true }} />)}</div>}
        </section>
        <aside className="flex flex-col gap-4">
          <Card className="p-5">
            <CardTitle icon={<Icon name="bell" size={18} />}>فعالیت‌های اخیر</CardTitle>
            {notes.length === 0 ? <p className="mt-3 text-sm text-ink-800/80">فعالیتی ثبت نشده است.</p> : (
              <ul className="mt-3 flex flex-col gap-3">
                {notes.map((n) => (<li key={n.id} className="text-sm"><p className="font-bold">{n.title}</p><p className="text-ink-800/80">{n.body}</p><time className="text-xs text-ink-500" dateTime={n.createdAt.toISOString()}>{formatJalali(n.createdAt, { time: true })}</time></li>))}
              </ul>
            )}
          </Card>
          <DarkCard className="p-5"><h2 className="font-extrabold">☀ نکته‌ی امروز</h2><p className="mt-2 text-sm leading-7 text-on-brand-2">{tip}</p></DarkCard>
        </aside>
      </div>
    </>
  );
}
