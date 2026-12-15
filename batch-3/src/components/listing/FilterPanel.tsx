import Link from "next/link";
import { NEIGHBORHOODS } from "@/data/demo/properties";
import { AMENITY_LABEL, type Amenity } from "@/data/demo/types";
import { Icon } from "@/components/ui/Icon";
import { Card } from "@/components/ui/Card";

type Raw = Record<string, string | string[] | undefined>;
const val = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const field = "h-10 w-full rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 px-3 text-sm focus:border-brown-500";

/** سایدبار فیلتر (صفحه‌ی اجاره، مطابق مرجع). فرم GET؛ مرتب‌سازی و نما حفظ می‌شوند. */
export function FilterPanel({ basePath, params, priceLabel = "قیمت (میلیون تومان)" }: { basePath: string; params: Raw; priceLabel?: string }) {
  const selectedAmenities = ([] as string[]).concat(params.amenity ?? []);
  const bedrooms = val(params.bedrooms);
  return (
    <Card className="overflow-hidden">
      <h2 className="flex items-center gap-2 border-b border-sand-300/60 bg-cream-200/60 px-5 py-4 text-base font-extrabold">
        <Icon name="filter" size={20} />فیلترهای جستجو
      </h2>
      <form action={basePath} method="get" className="flex flex-col gap-5 p-5">
        {params.sort && <input type="hidden" name="sort" value={val(params.sort)} />}
        {params.view && <input type="hidden" name="view" value={val(params.view)} />}
        {params.type && <input type="hidden" name="type" value={val(params.type)} />}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="f-q" className="text-sm font-bold">جستجو در آگهی‌ها</label>
          <input id="f-q" name="q" defaultValue={val(params.q)} maxLength={80} placeholder="مثلاً ویلا یا ونک" className={field} />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="f-neighborhood" className="text-sm font-bold">محله</label>
          <select id="f-neighborhood" name="neighborhood" defaultValue={val(params.neighborhood)} className={field}>
            <option value="">همه محله‌ها</option>
            {NEIGHBORHOODS.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-bold">{priceLabel}</legend>
          <div className="grid grid-cols-2 gap-2">
            <input name="minPrice" inputMode="numeric" defaultValue={val(params.minPrice)} placeholder="از" aria-label="حداقل قیمت" className={field} />
            <input name="maxPrice" inputMode="numeric" defaultValue={val(params.maxPrice)} placeholder="تا" aria-label="حداکثر قیمت" className={field} />
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-bold">متراژ (متر مربع)</legend>
          <div className="grid grid-cols-2 gap-2">
            <input name="minArea" inputMode="numeric" defaultValue={val(params.minArea)} placeholder="از" aria-label="حداقل متراژ" className={field} />
            <input name="maxArea" inputMode="numeric" defaultValue={val(params.maxArea)} placeholder="تا" aria-label="حداکثر متراژ" className={field} />
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-bold">تعداد اتاق خواب</legend>
          <div className="grid grid-cols-5 gap-1.5">
            {[["", "همه"], ["1", "۱"], ["2", "۲"], ["3", "۳"], ["4", "۴+"]].map(([v, l]) => (
              <label key={v} className="cursor-pointer">
                <input type="radio" name="bedrooms" value={v} defaultChecked={bedrooms === v} className="peer sr-only" />
                <span className="flex h-9 items-center justify-center rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 text-sm font-semibold peer-checked:bg-brown-700 peer-checked:text-on-brand peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-brown-500">{l}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-bold">امکانات ویژه</legend>
          <div className="flex flex-col gap-2">
            {(Object.keys(AMENITY_LABEL) as Amenity[]).map((a) => (
              <label key={a} className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" name="amenity" value={a} defaultChecked={selectedAmenities.includes(a)} className="h-4 w-4 accent-brown-700" />
                {AMENITY_LABEL[a]}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-2">
          <button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-brown-700 text-sm font-semibold text-on-brand hover:bg-brown-800">
            <Icon name="filter" size={18} />اعمال فیلترها
          </button>
          <Link href={basePath + (params.type ? `?type=${val(params.type)}` : "")} className="inline-flex h-11 items-center justify-center rounded-[var(--radius-control)] border border-sand-400 text-sm font-semibold text-ink-800 hover:bg-cream-200">حذف فیلترها</Link>
        </div>
      </form>
    </Card>
  );
}
