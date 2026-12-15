import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { ReplyForm } from "@/components/dashboard/ReplyForm";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getMessagingService } from "@/modules/messaging/container";
import { PropertyError } from "@/modules/property/types";
import { formatJalali } from "@/lib/date/jalali";

export const metadata: Metadata = { title: "گفتگو" };
export const dynamic = "force-dynamic";

export default async function ThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const user = (await getCurrentUser())!;
  const { id } = await params;
  let data;
  try { data = await (await getMessagingService()).thread(user, id); } catch (e) { if (e instanceof PropertyError) notFound(); throw e; }
  const { conversation: c, messages, me } = data;
  return (
    <>
      <div>
        <Link href="/dashboard/messages" className="text-sm underline">← همه‌ی پیام‌ها</Link>
        <h1 className="mt-2 text-xl font-extrabold">{c.propertyTitle}</h1>
        <p className="text-xs text-ink-500">گفتگو با {me === "buyer" ? c.ownerName : c.buyerName} · <Link href={`/properties/${c.propertyId}`} className="underline">مشاهده‌ی آگهی</Link></p>
      </div>
      <ul className="flex flex-col gap-3" aria-label="پیام‌ها">
        {messages.map((m) => {
          const mine = m.senderId === user.id;
          return (
            <li key={m.id} className={mine ? "self-start" : "self-end"}>
              <Card className={`max-w-xl whitespace-pre-wrap p-3 text-sm leading-7 ${mine ? "bg-cream-100" : ""}`}>
                {m.body}
                <time dateTime={m.createdAt.toISOString()} className="mt-1 block text-[11px] text-ink-500">{formatJalali(m.createdAt, { time: true })}</time>
              </Card>
            </li>
          );
        })}
      </ul>
      <ReplyForm conversationId={c.id} />
      <p className="text-xs text-ink-500">برای امنیت خود، پرداخت و اطلاعات حساس را در پیام ارسال نکنید.</p>
    </>
  );
}
