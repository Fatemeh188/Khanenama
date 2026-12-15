import { Badge } from "@/components/ui/Badge";
import { Card, CardTitle } from "@/components/ui/Card";
import { formatNumber, formatPercent, formatTomanShort } from "@/lib/format/number";
import { CONFIDENCE_LABEL, TIER_LABEL, VERDICT_LABEL, type EvaluationResult, type EvaluationSubject } from "@/modules/pricing/types";
import { TRANSACTION_LABEL } from "@/data/demo/types";

const UNIT_LABEL = { SALE: "قیمت هر متر", RENT: "اجاره‌ی ماهانه‌ی هر متر", FULL_DEPOSIT: "رهن هر متر" } as const;

/** گزارش بررسی قیمت. فقط نتیجه‌ی محاسبه‌شده‌ی سرور را نمایش می‌دهد. */
export function EvaluationReport({ subject, result, demo }: { subject: EvaluationSubject; result: EvaluationResult; demo: boolean }) {
  if (result.status === "insufficient") {
    return (
      <Card className="p-6" aria-label="نتیجه‌ی بررسی قیمت">
        <CardTitle>داده‌ی ناکافی</CardTitle>
        <p className="mt-3 text-sm leading-7">{result.reason}</p>
        <p className="mt-2 text-xs text-ink-500">آگهی مشابه یافت‌شده: {formatNumber(result.compCount, 0)}. به‌جای حدس زدن، حکمی صادر نمی‌شود.</p>
      </Card>
    );
  }
  const tone = result.verdict === "WITHIN" ? "success" : "featured";
  const angle = (Math.max(-30, Math.min(30, result.diffPercent)) / 30) * 80;
  return (
    <Card className="p-6" aria-label="نتیجه‌ی بررسی قیمت">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>نتیجه‌ی بررسی قیمت — {TRANSACTION_LABEL[subject.transaction]}</CardTitle>
        <div className="flex gap-2">{demo && <Badge tone="demo">با داده‌ی نمایشی</Badge>}<Badge tone="neutral">{CONFIDENCE_LABEL[result.confidence]}</Badge></div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-3">
        <div><p className="text-sm text-ink-500">مبلغ آگهی شما</p><p className="text-2xl font-extrabold">{formatTomanShort(subject.value)}</p></div>
        <div><p className="text-sm text-ink-500">برآورد بازه‌ی معمول</p><p className="text-lg font-extrabold">{formatTomanShort(result.fairLow)} تا {formatTomanShort(result.fairHigh)}</p><p className="text-xs text-ink-500">میانه: {formatTomanShort(result.fairMid)}</p></div>
        <div className="flex flex-col items-start gap-1">
          <p className="text-sm text-ink-500">اختلاف با میانه‌ی مشابه‌ها</p>
          <p className="text-2xl font-extrabold" dir="ltr">{result.diffPercent > 0 ? "+" : ""}{formatPercent(result.diffPercent)}</p>
          <Badge tone={tone}>{VERDICT_LABEL[result.verdict]}</Badge>
        </div>
      </div>

      <div className="mx-auto mt-6 w-56" role="img" aria-label={`نشانگر اختلاف ${formatPercent(result.diffPercent)} نسبت به میانه`}>
        <svg viewBox="0 0 200 110" className="w-full">
          <path d="M20 100a80 80 0 0 1 160 0" fill="none" stroke="var(--color-sand-300)" strokeWidth="14" strokeLinecap="round" />
          <path d="M60 36a80 80 0 0 1 80 0" fill="none" stroke="var(--color-success-600)" strokeWidth="14" />
          <g transform={`rotate(${angle} 100 100)`}><line x1="100" y1="100" x2="100" y2="38" stroke="var(--color-ink-800)" strokeWidth="4" strokeLinecap="round" /></g>
          <circle cx="100" cy="100" r="7" fill="var(--color-ink-800)" />
        </svg>
      </div>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-ink-500">{UNIT_LABEL[subject.transaction]} (آگهی شما)</dt><dd className="font-bold">{formatNumber(result.unitPrice, 0)} تومان</dd></div>
        <div><dt className="text-ink-500">میانه‌ی مشابه‌ها · بازه‌ی میانی (۲۵ تا ۷۵ درصد)</dt><dd className="font-bold">{formatNumber(result.medianUnit, 0)} · {formatNumber(result.p25Unit, 0)} تا {formatNumber(result.p75Unit, 0)}</dd></div>
        <div><dt className="text-ink-500">مبنای مقایسه</dt><dd className="font-bold">{TIER_LABEL[result.tier]} · {formatNumber(result.compCount, 0)} آگهی مشابه</dd></div>
      </dl>

      {result.nearest.length > 0 && (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-start text-sm">
            <caption className="mb-2 text-start font-bold">نزدیک‌ترین نمونه‌ها (از نظر متراژ)</caption>
            <thead className="text-ink-500"><tr><th className="py-1 text-start font-semibold">محله</th><th className="text-start font-semibold">متراژ</th><th className="text-start font-semibold">{UNIT_LABEL[subject.transaction]}</th></tr></thead>
            <tbody>{result.nearest.map((n) => <tr key={n.id} className="border-t border-sand-300/50"><td className="py-1.5">{n.neighborhood}</td><td>{formatNumber(n.area, 0)} متر</td><td>{formatNumber(n.unitPrice, 0)} تومان</td></tr>)}</tbody>
          </table>
        </div>
      )}

      <ul className="mt-5 list-disc space-y-1 ps-5 text-xs leading-6 text-ink-500">
        {result.warnings.map((w) => <li key={w}>{w}</li>)}
        <li>مبنای مقایسه «قیمت درخواستی آگهی‌های ثبت‌شده در خانه‌نما» است، نه قیمت نهایی معامله. این گزارش نظر کارشناس رسمی نیست.</li>
      </ul>
    </Card>
  );
}
