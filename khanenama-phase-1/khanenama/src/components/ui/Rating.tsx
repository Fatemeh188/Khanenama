import { formatNumber, formatRating } from "@/lib/format/number";
import { Icon } from "./Icon";

export function Rating({ value, count }: { value: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <Icon name="star" size={16} className="fill-gold-500 text-gold-500" />
      <span className="font-bold">{formatRating(value)}</span>
      {count !== undefined && <span className="text-brown-500">({formatNumber(count, 0)} نظر)</span>}
    </span>
  );
}
