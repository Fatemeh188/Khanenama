import type { Metadata } from "next";
import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Container";
import { Card, DarkCard, CardTitle } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Badge, DemoBadge } from "@/components/ui/Badge";
import { Field, Input, Select } from "@/components/ui/Field";
import { Rating } from "@/components/ui/Rating";
import { Icon, type IconName } from "@/components/ui/Icon";
import { formatNumber, formatToman, formatTomanShort, formatArea } from "@/lib/format/number";
import { formatIranMobile } from "@/lib/format/phone";
import { formatJalali, JALALI_MONTHS } from "@/lib/date/jalali";

export const metadata: Metadata = { title: "سیستم طراحی" };

const SWATCHES = [
  ["cream-100", "bg-cream-100", "پس‌زمینه"], ["cream-50", "bg-cream-50", "کارت"], ["sand-300", "bg-sand-300", "ماسه"],
  ["brown-500", "bg-brown-500", "قهوه‌ای متوسط"], ["brown-700", "bg-brown-700", "اصلی"], ["brown-900", "bg-brown-900", "متن"],
  ["rent-600", "bg-rent-600", "اجاره"], ["gold-500", "bg-gold-500", "ستاره"],
] as const;

const ICONS: IconName[] = ["home", "search", "heart", "bell", "user", "pin", "bed", "area", "floors", "star", "phone", "calendar", "link", "shield", "chart", "filter"];

export default function DesignSystemPage() {
  const now = new Date();
  return (
    <>
      <PageHero title="سیستم طراحی خانه‌نما" subtitle="توکن‌ها، اجزای رابط و ابزارهای فارسی‌سازی" />
      <Container className="flex flex-col gap-8 py-10">
        <Card className="p-6">
          <CardTitle>رنگ‌ها</CardTitle>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {SWATCHES.map(([name, cls, label]) => (
              <li key={name} className="flex flex-col gap-1.5">
                <span className={`h-14 rounded-[var(--radius-control)] border border-sand-300 ${cls}`} />
                <span className="text-xs font-bold ltr">{name}</span>
                <span className="text-xs text-brown-500">{label}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-6">
          <CardTitle>دکمه‌ها و برچسب‌ها</CardTitle>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button>جستجو</Button>
            <Button variant="secondary">تماس</Button>
            <Button variant="soft">ذخیره گزارش</Button>
            <Button variant="ghost">انصراف</Button>
            <ButtonLink href="/" size="lg">
              مشاهده پروفایل
              <Icon name="arrowLeft" size={18} flipRtl />
            </ButtonLink>
            <Button disabled>غیرفعال</Button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Badge tone="sale">فروش</Badge>
            <Badge tone="rent">اجاره</Badge>
            <Badge tone="featured">★ ویژه</Badge>
            <Badge tone="success">قیمت در محدوده معمول است</Badge>
            <DemoBadge />
          </div>
        </Card>

        <Card className="p-6">
          <CardTitle>فرم</CardTitle>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Field label="شماره موبایل" htmlFor="ds-phone" hint="مثال: ۰۹۱۲۳۴۵۶۷۸۹">
              <Input id="ds-phone" inputMode="tel" placeholder="۰۹۱۲…" dir="ltr" className="text-start" />
            </Field>
            <Field label="شهر" htmlFor="ds-city">
              <Select id="ds-city" defaultValue="tehran">
                <option value="tehran">تهران</option>
                <option value="karaj">کرج</option>
              </Select>
            </Field>
            <Field label="متراژ" htmlFor="ds-area" error="متراژ باید عدد باشد">
              <Input id="ds-area" aria-invalid="true" defaultValue="abc" />
            </Field>
          </div>
        </Card>

        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-6">
            <CardTitle>اعداد فارسی</CardTitle>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-brown-500">عدد با هزارگان</dt><dd className="font-bold">{formatNumber(1234567)}</dd>
              <dt className="text-brown-500">قیمت کامل</dt><dd className="font-bold">{formatToman(8_500_000_000)}</dd>
              <dt className="text-brown-500">قیمت کوتاه</dt><dd className="font-bold">{formatTomanShort(14_000_000_000)}</dd>
              <dt className="text-brown-500">اجاره ماهانه</dt><dd className="font-bold">{formatTomanShort(60_000_000, "/ماه")}</dd>
              <dt className="text-brown-500">متراژ</dt><dd className="font-bold">{formatArea(140)}</dd>
              <dt className="text-brown-500">موبایل</dt><dd className="font-bold">{formatIranMobile("+989123456789")}</dd>
              <dt className="text-brown-500">امتیاز</dt><dd><Rating value={4.8} count={289} /></dd>
            </dl>
          </Card>
          <Card className="p-6">
            <CardTitle>تقویم جلالی</CardTitle>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-brown-500">امروز</dt><dd className="font-bold">{formatJalali(now)}</dd>
              <dt className="text-brown-500">با روز هفته</dt><dd className="font-bold">{formatJalali(now, { style: "weekday" })}</dd>
              <dt className="text-brown-500">عددی</dt><dd className="font-bold">{formatJalali(now, { style: "numeric" })}</dd>
              <dt className="text-brown-500">با ساعت (تهران)</dt><dd className="font-bold">{formatJalali(now, { time: true })}</dd>
            </dl>
            <p className="mt-4 text-xs leading-6 text-brown-500">ماه‌ها: {JALALI_MONTHS.join("، ")}</p>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <DarkCard className="p-6">
            <h3 className="font-bold">کارت تیره</h3>
            <p className="mt-2 text-sm text-cream-200">مثل «مشاوران برتر ماه» در طراحی</p>
          </DarkCard>
          <Card className="p-6 md:col-span-2">
            <div className="flex items-center justify-between">
              <CardTitle>آیکون‌ها</CardTitle>
              <span className="text-xs text-brown-500">فلش‌ها در RTL خودکار برمی‌گردند</span>
            </div>
            <ul className="mt-4 flex flex-wrap gap-4 text-brown-700">
              {ICONS.map((n) => (
                <li key={n} title={n}><Icon name={n} size={26} /></li>
              ))}
            </ul>
          </Card>
        </div>

        <Card className="p-6">
          <CardTitle>حالت بارگذاری (Skeleton)</CardTitle>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex flex-col gap-2" aria-hidden="true">
                <div className="skeleton h-32" />
                <div className="skeleton h-4 w-3/4" />
                <div className="skeleton h-4 w-1/2" />
              </div>
            ))}
          </div>
        </Card>
      </Container>
    </>
  );
}
