import { formatNumber } from "@/lib/format/number";
import type { SeriesPoint } from "@/data/demo/market";

interface Props {
  points: SeriesPoint[];
  /** تقسیم مقدار برای برچسب محور (پیش‌فرض میلیون) */
  unit?: number;
  unitLabel?: string;
  height?: number;
  ariaLabel: string;
}

const W = 800;
const PAD = { top: 28, right: 24, bottom: 36, left: 52 };

function niceTicks(min: number, max: number, count = 4): number[] {
  const span = max - min || 1;
  const raw = span / count;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) as number;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step; v += step) ticks.push(v);
  return ticks;
}

/** نمودار خطی سرور‌رندر (SVG خالص، بدون JS). محور زمان چپ→راست، مطابق طراحی مرجع. */
export function LineChart({ points, unit = 1_000_000, unitLabel = "میلیون تومان", height = 280, ariaLabel }: Props) {
  if (points.length < 2) return <p className="text-sm text-ink-500">داده‌ی کافی برای نمودار وجود ندارد.</p>;
  const H = height;
  const values = points.map((p) => p.value);
  const ticks = niceTicks(Math.min(...values), Math.max(...values));
  const yMin = ticks[0] as number;
  const yMax = ticks[ticks.length - 1] as number;
  const x = (i: number) => PAD.left + (i * (W - PAD.left - PAD.right)) / (points.length - 1);
  const y = (v: number) => PAD.top + ((yMax - v) * (H - PAD.top - PAD.bottom)) / (yMax - yMin || 1);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(" ");
  const area = `${line} L${x(points.length - 1).toFixed(1)} ${H - PAD.bottom} L${PAD.left} ${H - PAD.bottom} Z`;
  const last = points[points.length - 1] as SeriesPoint;
  const labelEvery = Math.ceil(points.length / 12);
  const showDots = points.length <= 14;

  return (
    <figure className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} className="h-auto w-full" style={{ direction: "ltr" }}>
        <defs>
          <linearGradient id="lc-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--color-ink-500)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--color-ink-500)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--color-sand-300)" strokeDasharray="3 4" />
            <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize="12" fill="var(--color-ink-500)">{formatNumber(t / unit, 0)}</text>
          </g>
        ))}
        <path d={area} fill="url(#lc-fill)" />
        <path d={line} fill="none" stroke="var(--color-ink-700)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {showDots && points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.value)} r="3.5" fill="var(--color-ink-700)" />)}
        {points.map((p, i) => i % labelEvery === 0 || i === points.length - 1 ? (
          <text key={`l${i}`} x={x(i)} y={H - 12} textAnchor="middle" fontSize="12" fill="var(--color-ink-800)">{p.label}</text>
        ) : null)}
        <g transform={`translate(${x(points.length - 1) - 34} ${y(last.value) - 30})`}>
          <rect width="68" height="22" rx="11" fill="var(--color-ink-700)" />
          <text x="34" y="15" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--color-cream-50)">{formatNumber(last.value / unit, 0)}</text>
        </g>
        <circle cx={x(points.length - 1)} cy={y(last.value)} r="5.5" fill="var(--color-cream-50)" stroke="var(--color-ink-700)" strokeWidth="2.5" />
      </svg>
      <figcaption className="mt-1 text-xs text-ink-500">محور عمودی: {unitLabel}</figcaption>
    </figure>
  );
}
