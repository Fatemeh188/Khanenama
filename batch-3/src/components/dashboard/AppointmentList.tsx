import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { formatJalali } from "@/lib/date/jalali";
import { formatIranMobile } from "@/lib/format/phone";
import { APPOINTMENT_LABEL, type AppointmentView } from "@/modules/appointment/types";
import { AppointmentActions } from "./AppointmentActions";

const TONE = { PENDING: "featured", CONFIRMED: "success", DECLINED: "neutral", CANCELLED: "neutral", EXPIRED: "neutral" } as const;

export function AppointmentList({ items, empty }: { items: AppointmentView[]; empty: string }) {
  if (items.length === 0) return <Card className="p-6 text-center text-sm text-ink-800/80">{empty}</Card>;
  return (
    <ul className="flex flex-col gap-3">
      {items.map((a) => (
        <li key={a.id}>
          <Card className="flex flex-col gap-3 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <Link href={`/properties/${a.propertyId}`} className="font-extrabold hover:text-ink-600">{a.propertyTitle}</Link>
                <p className="mt-1 text-sm text-ink-800/80">{formatJalali(a.startsAt, { style: "weekday", time: true })}</p>
              </div>
              <Badge tone={TONE[a.status]}>{APPOINTMENT_LABEL[a.status]}</Badge>
            </div>
            {a.role === "owner" && (
              <p className="text-sm">درخواست‌دهنده: <b>{a.requesterName ?? "کاربر خانه‌نما"}</b>{a.requesterPhone ? <> · <bdi dir="ltr">{formatIranMobile(a.requesterPhone)}</bdi></> : <span className="text-ink-500"> · شماره پس از تأیید نمایش داده می‌شود</span>}</p>
            )}
            {a.note && <p className="text-sm text-ink-800/80">پیام درخواست: {a.note}</p>}
            {a.responseNote && <p className="text-sm text-ink-800/80">پاسخ مالک: {a.responseNote}</p>}
            <AppointmentActions id={a.id} canRespond={a.canRespond} canCancel={a.canCancel} />
          </Card>
        </li>
      ))}
    </ul>
  );
}
