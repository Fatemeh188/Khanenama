import { EmptyBlock } from "@/components/ui/EmptyBlock";
import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { MarkAllRead } from "@/components/dashboard/MarkAllRead";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getNotificationService } from "@/modules/appointment/container";
import { formatJalali } from "@/lib/date/jalali";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "اعلان‌ها" };

export default async function NotificationsPage() {
  const user = (await getCurrentUser())!;
  const items = await (await getNotificationService()).list(user.id, 50);
  const unread = items.filter((i) => !i.readAt).length;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">اعلان‌ها</h1>
        <MarkAllRead disabled={unread === 0} />
      </div>
      {items.length === 0 ? <EmptyBlock kind="bell" title="اعلانی ندارید" hint="وضعیت آگهی‌ها، بازدیدها و پیام‌ها اینجا اعلام می‌شود." /> : (
        <ul className="flex flex-col gap-2">
          {items.map((n) => (
            <li key={n.id}>
              <Card className={cn("p-4", !n.readAt && "border-brown-500/50 bg-cream-100")}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-extrabold">{!n.readAt && <span className="me-2 inline-block h-2 w-2 rounded-full bg-danger-600" aria-label="خوانده‌نشده" />}{n.title}</h2>
                  <time dateTime={n.createdAt.toISOString()} className="text-xs text-ink-500">{formatJalali(n.createdAt, { time: true })}</time>
                </div>
                <p className="mt-1 text-sm leading-7 text-ink-800/90">{n.body}</p>
                {n.href && <Link href={n.href} className="mt-2 inline-block text-sm font-semibold underline">مشاهده</Link>}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
