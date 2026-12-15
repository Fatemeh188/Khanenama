import { median } from "./stats";
import { MIN_BUCKET } from "./market";
import type { PricedListing } from "./types";
import type { PropertyKind } from "../../data/demo/types";

export interface NeighborhoodReport {
  name: string;
  saleCount: number;
  rentCount: number;
  fullDepositCount: number;
  /** میانه‌ها فقط با دست‌کم MIN_BUCKET آگهی؛ وگرنه null */
  medianSalePpm2: number | null;
  medianSalePrice: number | null;
  medianRent: number | null;
  medianFullDeposit: number | null;
  medianArea: number | null;
  kinds: Array<{ kind: PropertyKind; count: number }>;
  /** نسبت میانه‌ی قیمت هر متر محله به میانه‌ی شهر (۱ = برابر) */
  vsCityRatio: number | null;
}

const med = (xs: number[]) => (xs.length >= MIN_BUCKET ? Math.round(median(xs)) : null);

export function neighborhoodReport(all: readonly PricedListing[], name: string): NeighborhoodReport {
  const here = all.filter((l) => l.neighborhood === name);
  const of = (t: PricedListing["transaction"], ls: readonly PricedListing[]) => ls.filter((l) => l.transaction === t && l.value > 0);
  const sale = of("SALE", here).filter((l) => l.area > 0);
  const citySale = of("SALE", all).filter((l) => l.area > 0);
  const salePpm2 = med(sale.map((l) => l.value / l.area));
  const cityPpm2 = med(citySale.map((l) => l.value / l.area));
  const kinds = new Map<PropertyKind, number>();
  for (const l of here) kinds.set(l.kind, (kinds.get(l.kind) ?? 0) + 1);
  return {
    name,
    saleCount: sale.length,
    rentCount: of("RENT", here).length,
    fullDepositCount: of("FULL_DEPOSIT", here).length,
    medianSalePpm2: salePpm2,
    medianSalePrice: med(sale.map((l) => l.value)),
    medianRent: med(of("RENT", here).map((l) => l.value)),
    medianFullDeposit: med(of("FULL_DEPOSIT", here).map((l) => l.value)),
    medianArea: med(here.filter((l) => l.area > 0).map((l) => l.area)),
    kinds: [...kinds.entries()].map(([kind, count]) => ({ kind, count })).sort((a, b) => b.count - a.count),
    vsCityRatio: salePpm2 !== null && cityPpm2 !== null && cityPpm2 > 0 ? Math.round((salePpm2 / cityPpm2) * 100) / 100 : null,
  };
}
