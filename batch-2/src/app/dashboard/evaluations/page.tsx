import { EmptyBlock } from "@/components/ui/EmptyBlock";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DeleteEvaluation } from "@/components/dashboard/DeleteEvaluation";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getEvaluationService } from "@/modules/pricing/source";
import { CONFIDENCE_LABEL, VERDICT_LABEL } from "@/modules/pricing/types";
import { TRANSACTION_LABEL } from "@/data/demo/types";
import { formatJalali } from "@/lib/date/jalali";
import { formatNumber, formatPercent, formatTomanShort } from "@/lib/format/number";

export const metadata: Metadata = { title: "بررسی‌های قیمت" };

export default async function EvaluationsPage() {
  const user = (await getCurrentUser())!;
  const items = await (await getEvaluationService()).list(user);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">بررسی‌های قیمت</h1>
        <ButtonLink href="/price-check?mode=manual">بررسی جدید</ButtonLink>
      </div>
      <p className="text-xs leading-6 text-ink-500">نتیجه‌ی هر بررسی در لحظه‌ی ثبت، با آگهی‌های همان زمان محاسبه شده است و بعداً تغییر نمی‌کند.</p>
      {items.length === 0 ? <EmptyBlock kind="chart" title="بررسی ذخیره‌شده‌ای ندارید" hint="از صفحه‌ی بررسی قیمت، نتیجه را در داشبورد ذخیره کنید." action={{ href: "/price-check", label: "بررسی قیمت ملک" }} /> : (
        <ul className="flex flex-col gap-3">
          {items.map((e) => (
            <li key={e.id}>
              <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-extrabold">{TRANSACTION_LABEL[e.subject.transaction]} · {e.subject.neighborhood} · {formatNumber(e.subject.area, 0)} متر</p>
                  <p className="text-sm text-ink-800/80">مبلغ: {formatTomanShort(e.subject.value)} · <time dateTime={e.createdAt.toISOString()}>{formatJalali(e.createdAt, { time: true })}</time></p>
                  {e.result.status === "ok" && <p className="mt-1 text-xs text-ink-500">اختلاف با میانه: {formatPercent(e.result.diffPercent)} · {formatNumber(e.result.compCount, 0)} آگهی مشابه · {CONFIDENCE_LABEL[e.result.confidence]}</p>}
                </div>
                <div className="flex items-center gap-3">
                  {e.result.status === "ok" ? <Badge tone={e.result.verdict === "WITHIN" ? "success" : "featured"}>{VERDICT_LABEL[e.result.verdict]}</Badge> : <Badge tone="neutral">داده‌ی ناکافی</Badge>}
                  <Link href={`/price-check?mode=manual&transaction=${e.subject.transaction}&kind=${e.subject.kind}&neighborhood=${encodeURIComponent(e.subject.neighborhood)}&area=${e.subject.area}&bedrooms=${e.subject.bedrooms}&age=${e.subject.age}&value=${e.subject.value / 1_000_000}`} className="text-sm font-semibold underline">بررسی دوباره</Link>
                  <DeleteEvaluation id={e.id} />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
