import { NEIGHBORHOODS } from "@/data/demo/properties";
import { Icon } from "@/components/ui/Icon";

export type SearchMode = "buy" | "rent" | "full";

export const AREA_OPTIONS: Array<[string, string]> = [["", "همه متراژها"], ["0-80", "تا ۸۰ متر"], ["80-120", "۸۰ تا ۱۲۰ متر"], ["120-200", "۱۲۰ تا ۲۰۰ متر"], ["200-", "بالای ۲۰۰ متر"]];
export const PRICE_OPTIONS: Record<SearchMode, Array<[string, string]>> = {
  buy: [["", "همه قیمت‌ها"], ["0-5000", "تا ۵ میلیارد"], ["5000-10000", "۵ تا ۱۰ میلیارد"], ["10000-20000", "۱۰ تا ۲۰ میلیارد"], ["20000-", "بیش از ۲۰ میلیارد"]],
  rent: [["", "همه قیمت‌ها"], ["0-20", "تا ۲۰ میلیون در ماه"], ["20-40", "۲۰ تا ۴۰ میلیون"], ["40-", "بیش از ۴۰ میلیون"]],
  full: [["", "همه قیمت‌ها"], ["0-3000", "تا ۳ میلیارد"], ["3000-6000", "۳ تا ۶ میلیارد"], ["6000-", "بیش از ۶ میلیارد"]],
};

const sel = "h-11 w-full appearance-none rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 px-3 text-sm text-ink-900 focus:border-brown-500";

/** نوار جستجوی افقی (صفحه‌ی اصلی و خرید). فرم GET ساده است و بدون JS کار می‌کند. */
export function SearchBar({ mode, action, defaults = {}, typeValue }: { mode: SearchMode; action: string; defaults?: Record<string, string | undefined>; typeValue?: string }) {
  return (
    <form action={action} method="get" className="grid gap-2 rounded-[var(--radius-card)] bg-cream-100/95 p-3 shadow-[var(--shadow-card)] sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr_auto]" role="search" aria-label="جستجوی ملک">
      {typeValue && <input type="hidden" name="type" value={typeValue} />}
      <label className="sr-only" htmlFor="sb-neighborhood">محله</label>
      <select id="sb-neighborhood" name="neighborhood" defaultValue={defaults.neighborhood ?? ""} className={sel}>
        <option value="">تهران — همه محله‌ها</option>
        {NEIGHBORHOODS.map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
      <label className="sr-only" htmlFor="sb-area">متراژ</label>
      <select id="sb-area" name="area" defaultValue={defaults.area ?? ""} className={sel}>{AREA_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      <label className="sr-only" htmlFor="sb-bedrooms">تعداد اتاق</label>
      <select id="sb-bedrooms" name="bedrooms" defaultValue={defaults.bedrooms ?? ""} className={sel}>
        <option value="">همه اتاق‌ها</option><option value="1">۱ خواب</option><option value="2">۲ خواب</option><option value="3">۳ خواب</option><option value="4">۴ خواب و بیشتر</option>
      </select>
      <label className="sr-only" htmlFor="sb-price">محدوده قیمت</label>
      <select id="sb-price" name="price" defaultValue={defaults.price ?? ""} className={sel}>{PRICE_OPTIONS[mode].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      <button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-brown-700 px-6 text-sm font-semibold text-on-brand hover:bg-brown-800 sm:col-span-2 lg:col-span-1">
        <Icon name="search" size={18} />جست‌وجو
      </button>
    </form>
  );
}
