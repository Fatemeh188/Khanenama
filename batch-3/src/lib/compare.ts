import type { DemoProperty } from "../data/demo/types";

/** قیمت هر متر برای فروش؛ برای سایر معاملات null (مبلغ ماهانه/رهن با قیمت فروش قابل‌مقایسه نیست). */
export function pricePerSqm(p: Pick<DemoProperty, "transaction" | "price" | "area">): number | null {
  return p.transaction === "SALE" && p.area > 0 ? Math.round((p.price ?? 0) / p.area) : null;
}

/** شناسه‌ی «بهترین» هر ردیف؛ فقط اگر دست‌کم دو مورد هم‌نوع مقایسه شوند و برنده یکتا باشد. */
export function bestIds(items: readonly DemoProperty[]): { price: string | null; perSqm: string | null; area: string | null } {
  const sameTx = items.length > 1 && items.every((p) => p.transaction === items[0]!.transaction);
  const unique = (vals: Array<[string, number]>, dir: "min" | "max"): string | null => {
    if (vals.length < 2) return null;
    const best = dir === "min" ? Math.min(...vals.map((v) => v[1])) : Math.max(...vals.map((v) => v[1]));
    const w = vals.filter((v) => v[1] === best);
    return w.length === 1 ? w[0]![0] : null;
  };
  return {
    price: sameTx ? unique(items.flatMap((p) => (p.price === undefined ? [] : [[p.id, p.price] as [string, number]])), "min") : null,
    perSqm: unique(items.flatMap((p) => { const v = pricePerSqm(p); return v === null ? [] : [[p.id, v] as [string, number]]; }), "min"),
    area: unique(items.map((p) => [p.id, p.area]), "max"),
  };
}
