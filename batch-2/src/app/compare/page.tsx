import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { DemoNotice } from "@/components/listing/DemoNotice";
import { priceLabel } from "@/components/property/PropertyCard";
import { isLiveData } from "@/modules/property/container";
import { loadListings } from "@/modules/property/listing-source";
import { AMENITY_LABEL, KIND_LABEL, TRANSACTION_LABEL, type DemoProperty } from "@/data/demo/types";
import { bestIds, pricePerSqm } from "@/lib/compare";
import { formatArea, formatNumber, formatRating, formatTomanShort } from "@/lib/format/number";

export const metadata: Metadata = { title: "مقایسه‌ی ملک" };
const MAX = 3;

type Params = Promise<Record<string, string | string[] | undefined>>;

/** شناسه‌ها از `id` (تکراری) یا `ids` (با کاما)؛ فقط شناسه‌های معتبر، یکتا، حداکثر ۳ مورد. */
function pickIds(params: Awaited<Params>, all: DemoProperty[]): string[] {
  const known = new Set(all.map((p) => p.id));
  const raw = ([] as string[]).concat(params.id ?? []).concat(String(params.ids ?? "").split(","));
  return [...new Set(raw.map((s) => s.trim()).filter((s) => s && known.has(s)))].slice(0, MAX);
}

export default async function ComparePage({ searchParams }: { searchParams: Params }) {
  const all = await loadListings();
  const ids = pickIds(await searchParams, all);
  const items = ids.map((id) => all.find((p) => p.id === id)) as DemoProperty[];
  const best = bestIds(items);
  const rows: Array<[string, (p: DemoProperty) => string]> = [
    ["قیمت", priceLabel],
    ["قیمت هر متر", (p) => { const v = pricePerSqm(p); return v === null ? "—" : formatTomanShort(v); }],
    ["نوع معامله", (p) => TRANSACTION_LABEL[p.transaction]],
    ["نوع ملک", (p) => KIND_LABEL[p.kind]],
    ["محله", (p) => p.neighborhood],
    ["متراژ", (p) => formatArea(p.area)],
    ["اتاق خواب", (p) => formatNumber(p.bedrooms, 0)],
    ["سن بنا", (p) => `${formatNumber(p.age, 0)} سال`],
    ["امکانات", (p) => p.amenities.map((a) => AMENITY_LABEL[a]).join("، ") || "—"],
    ["امتیاز", (p) => (p.reviewCount > 0 ? `${formatRating(p.rating)} (${formatNumber(p.reviewCount, 0)} نظر)` : "—")],
  ];
  return (
    <>
      <PageHero title="مقایسه‌ی ملک" subtitle={`تا ${formatNumber(MAX, 0)} آگهی را کنار هم ببینید`} />
      <Container className="flex flex-col gap-6 py-8">
        {!isLiveData() && <DemoNotice />}
        <Card className="p-5">
          <form method="get" action="/compare" className="flex flex-col gap-4">
            <fieldset>
              <legend className="mb-3 text-sm font-extrabold">آگهی‌ها را انتخاب کنید (حداکثر {formatNumber(MAX, 0)} مورد)</legend>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {all.map((p) => (
                  <label key={p.id} className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-control)] border border-sand-300 bg-cream-100 px-3 py-2 text-sm has-[:checked]:border-brown-700 has-[:checked]:bg-sand-300/50">
                    <input type="checkbox" name="id" value={p.id} defaultChecked={ids.includes(p.id)} className="h-4 w-4 accent-brown-700" />
                    <span className="truncate">{p.title}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <button type="submit" className="inline-flex h-11 w-fit items-center rounded-[var(--radius-control)] bg-brown-700 px-6 text-sm font-semibold text-on-brand hover:bg-brown-800">مقایسه</button>
          </form>
        </Card>

        {items.length < 2 ? (
          <p className="rounded-[var(--radius-card)] border border-dashed border-sand-400 bg-cream-50 p-8 text-center text-ink-800/80">
            برای مقایسه حداقل دو آگهی انتخاب کنید.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-[var(--radius-card)] border border-sand-300/60 bg-cream-50 shadow-[var(--shadow-card)]">
            <table className="w-full min-w-[40rem] text-sm">
              <caption className="sr-only">جدول مقایسه‌ی آگهی‌ها</caption>
              <thead>
                <tr className="align-bottom">
                  <th scope="col" className="w-32 p-4 text-start text-ink-500">ویژگی</th>
                  {items.map((p) => (
                    <th key={p.id} scope="col" className="p-4 text-start">
                      <Link href={`/properties/${p.id}`} className="flex flex-col gap-2 hover:text-ink-600">
                        <span className="relative block aspect-[16/10] overflow-hidden rounded-[var(--radius-control)]">{p.images[0] ? <Image src={p.images[0]} alt="" fill sizes="30vw" className="object-cover" /> : null}</span>
                        <span className="font-extrabold">{p.title}</span>
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([label, get]) => (
                  <tr key={label} className="border-t border-sand-300/50">
                    <th scope="row" className="p-4 text-start font-semibold text-ink-500">{label}</th>
                    {items.map((p) => { const win = (label === "قیمت" && best.price === p.id) || (label === "قیمت هر متر" && best.perSqm === p.id) || (label === "متراژ" && best.area === p.id); return <td key={p.id} className="p-4 font-bold">{get(p)}{win && <span className="ms-2 rounded-full bg-sand-300/60 px-2 py-0.5 text-[11px] font-semibold text-ink-800">بهترین</span>}</td>; })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Container>
    </>
  );
}
