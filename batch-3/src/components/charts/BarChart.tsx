import { formatNumber } from "@/lib/format/number";
import type { DistrictBar } from "@/data/demo/market";

const W = 520;
const H = 240;
const PAD = { top: 16, right: 12, bottom: 32, left: 44 };

/** نمودار میله‌ای دوتایی (سال گذشته در برابر امسال) — SVG سرورِ رندر. */
export function BarChart({ data, unit = 1_000_000, ariaLabel, legend = ["سال گذشته", "امسال"] }: { data: DistrictBar[]; unit?: number; ariaLabel: string; legend?: [string, string] }) {
  const max = Math.ceil(Math.max(...data.flatMap((d) => [d.lastYear, d.thisYear])) / 50_000_000) * 50_000_000;
  const innerH = H - PAD.top - PAD.bottom;
  const group = (W - PAD.left - PAD.right) / data.length;
  const barW = Math.min(26, group / 3);
  const y = (v: number) => PAD.top + innerH - (v / max) * innerH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} className="h-auto w-full" style={{ direction: "ltr" }}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--color-sand-300)" strokeDasharray="3 4" />
            <text x={PAD.left - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--color-ink-500)">{formatNumber(t / unit, 0)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = PAD.left + group * i + group / 2;
          return (
            <g key={d.label}>
              <rect x={cx - barW - 2} y={y(d.lastYear)} width={barW} height={y(0) - y(d.lastYear)} rx="4" fill="var(--color-sand-400)" />
              <rect x={cx + 2} y={y(d.thisYear)} width={barW} height={y(0) - y(d.thisYear)} rx="4" fill="var(--color-ink-700)" />
              <text x={cx} y={H - 10} textAnchor="middle" fontSize="12" fill="var(--color-ink-800)">{d.label}</text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 flex items-center gap-4 text-xs text-ink-500">
        <span className="inline-flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full bg-sand-400" />{legend[0]}</span>
        <span className="inline-flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full bg-brown-700" />{legend[1]}</span>
        <span>واحد: میلیون تومان بر متر مربع</span>
      </figcaption>
    </figure>
  );
}
