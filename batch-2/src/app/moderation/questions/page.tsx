import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { DecisionForm } from "@/components/moderation/DecisionForm";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getQaService } from "@/modules/qa/container";
import { can } from "@/modules/rbac/permissions";
import { isLiveData } from "@/modules/property/container";
import { formatJalali } from "@/lib/date/jalali";
import { formatNumber } from "@/lib/format/number";

export const metadata: Metadata = { title: "پرسش‌های آگهی" };

export default async function QuestionsQueuePage() {
  const user = (await getCurrentUser())!;
  if (!can(user, "property:moderate")) redirect("/moderation");
  const items = isLiveData() ? await (await getQaService()).listPending(user) : [];
  return (
    <>
      <h1 className="text-2xl font-extrabold">پرسش‌های در انتظار ({formatNumber(items.length, 0)})</h1>
      {!isLiveData() ? <Card className="p-6 text-sm">این بخش به پایگاه‌داده نیاز دارد و در حالت نمایشی غیرفعال است.</Card>
        : items.length === 0 ? <Card className="p-8 text-center text-ink-800/80">پرسشی در انتظار نیست.</Card> : (
          <ul className="flex flex-col gap-3">
            {items.map((q) => (
              <li key={q.id}>
                <Card className="flex flex-col gap-3 p-4">
                  <p className="text-xs text-ink-500"><Link href={`/properties/${q.propertyId}`} className="underline">{q.propertyTitle}</Link> · {q.askerName} · <time dateTime={q.createdAt.toISOString()}>{formatJalali(q.createdAt, { time: true })}</time></p>
                  <p className="whitespace-pre-wrap text-sm leading-7">{q.text}</p>
                  <DecisionForm endpoint={`/api/moderation/questions/${q.id}`} noteLabel="دلیل رد (برای رد الزامی)" options={[{ value: "approve", label: "تأیید و انتشار", variant: "primary" }, { value: "reject", label: "رد", needsNote: true, variant: "ghost" }]} />
                </Card>
              </li>
            ))}
          </ul>
        )}
    </>
  );
}
