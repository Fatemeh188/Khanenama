import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { DecisionForm } from "@/components/moderation/DecisionForm";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getReportService } from "@/modules/moderation-container";
import { REPORT_REASON_LABEL } from "@/modules/report/types";
import { can } from "@/modules/rbac/permissions";
import { isLiveData } from "@/modules/property/container";
import { formatJalali } from "@/lib/date/jalali";
import { formatNumber } from "@/lib/format/number";

export const metadata: Metadata = { title: "گزارش‌های تخلف" };

export default async function ReportsPage() {
  const user = (await getCurrentUser())!;
  if (!can(user, "report:handle")) redirect("/moderation");
  const items = await (await getReportService()).listOpen(user);
  const canTakeDown = can(user, "property:moderate");
  return (
    <>
      <h1 className="text-2xl font-extrabold">گزارش‌های باز ({formatNumber(items.length, 0)})</h1>
      {!isLiveData() ? <Card className="p-6 text-sm">این بخش به پایگاه‌داده نیاز دارد و در حالت نمایشی غیرفعال است.</Card>
        : items.length === 0 ? <Card className="p-8 text-center text-ink-800/80">گزارش بازی وجود ندارد.</Card> : (
          <ul className="flex flex-col gap-3">
            {items.map((r) => (
              <li key={r.id}>
                <Card className="flex flex-col gap-3 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link href={`/properties/${r.propertyId}`} className="font-extrabold underline">{r.propertyTitle}</Link>
                    <div className="flex items-center gap-2"><Badge tone="featured">{REPORT_REASON_LABEL[r.reason]}</Badge><time dateTime={r.createdAt.toISOString()} className="text-xs text-ink-500">{formatJalali(r.createdAt, { time: true })}</time></div>
                  </div>
                  {r.text && <p className="text-sm leading-7">{r.text}</p>}
                  <DecisionForm endpoint={`/api/moderation/reports/${r.id}`} noteLabel="توضیح (برای جمع‌کردن آگهی الزامی)" options={[
                    { value: "dismiss", label: "بی‌پایه" },
                    { value: "resolve", label: "رسیدگی شد (بدون جمع‌کردن)" },
                    ...(canTakeDown ? [{ value: "take-down", label: "جمع‌کردن آگهی", needsNote: true, variant: "ghost" as const }] : []),
                  ]} />
                </Card>
              </li>
            ))}
          </ul>
        )}
    </>
  );
}
