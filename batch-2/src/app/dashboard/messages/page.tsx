import { EmptyBlock } from "@/components/ui/EmptyBlock";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getMessagingService } from "@/modules/messaging/container";
import { formatJalali } from "@/lib/date/jalali";
import { formatNumber } from "@/lib/format/number";

export const metadata: Metadata = { title: "پیام‌ها" };

export default async function MessagesPage() {
  const user = (await getCurrentUser())!;
  const items = await (await getMessagingService()).list(user);
  return (
    <>
      <h1 className="text-2xl font-extrabold">پیام‌ها</h1>
      {items.length === 0 ? <EmptyBlock kind="inbox" title="هنوز گفتگویی ندارید" hint="از صفحه‌ی هر آگهی می‌توانید به مالک پیام بدهید؛ پاسخ‌ها همین‌جا می‌آید." action={{ href: "/buy", label: "دیدن آگهی‌ها" }} /> : (
        <ul className="flex flex-col gap-3">
          {items.map((c) => {
            const mineIsBuyer = c.buyerId === user.id;
            const unread = mineIsBuyer ? c.buyerUnread : c.ownerUnread;
            return (
              <li key={c.id}>
                <Link href={`/dashboard/messages/${c.id}`} className="block">
                  <Card className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate font-extrabold">{c.propertyTitle}</p>
                      <p className="text-xs text-ink-500">{mineIsBuyer ? c.ownerName : c.buyerName} · <time dateTime={c.lastMessageAt.toISOString()}>{formatJalali(c.lastMessageAt, { time: true })}</time></p>
                      <p className="mt-1 truncate text-sm text-ink-800/80">{c.lastMessagePreview}</p>
                    </div>
                    {unread > 0 && <Badge tone="featured">{formatNumber(unread, 0)} جدید</Badge>}
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
