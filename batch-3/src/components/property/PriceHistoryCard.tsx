import { Card } from "@/components/ui/Card";
import { changePercent, type PriceChange } from "@/modules/price-history";
import { formatJalali } from "@/lib/date/jalali";
import { formatPercent, formatTomanShort } from "@/lib/format/number";

export function PriceHistoryCard({ changes }: { changes: PriceChange[] }) {
  if (changes.length === 0) return null;
  return (
    <Card className="p-6">
      <h2 className="text-base font-extrabold">تغییرات قیمت</h2>
      <ul className="mt-3 flex flex-col gap-2 text-sm">
        {changes.map((c) => {
          const pct = changePercent(c.from, c.to);
          return (
            <li key={c.at.toISOString()} className="flex items-center justify-between gap-3 border-b border-sand-300/50 pb-2 last:border-0">
              <time dateTime={c.at.toISOString()} className="text-ink-500">{formatJalali(c.at)}</time>
              <span className="font-bold">{formatTomanShort(c.from)} ← {formatTomanShort(c.to)}{pct !== null && <span className="ms-2 text-xs text-ink-500">({formatPercent(pct)})</span>}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
