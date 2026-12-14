import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { formatJalali } from "@/lib/date/jalali";

/** صفحه‌ی اصلی موقت — صفحه‌ی اصلی واقعی (طبق مرجع ۰۱) در فاز ۲ ساخته می‌شود. */
export default function HomePage() {
  return (
    <>
      <PageHero title="خانه بعدی‌ات را هوشمندانه پیدا کن!" subtitle="جست‌وجو، مقایسه قیمت و انتخاب مطمئن ملک در یک جا" />
      <Container className="py-10">
        <Card className="flex flex-col items-start gap-4 p-6 sm:p-8">
          <Badge tone="neutral">فاز ۱ — زیرساخت</Badge>
          <h2 className="text-xl font-bold">سایت در حال ساخت است</h2>
          <p className="max-w-2xl leading-8 text-brown-800/90">
            زیرساخت، سیستم طراحی، راست‌چین (RTL)، ارقام فارسی، تقویم جلالی و PWA آماده شده‌اند. صفحات خرید، اجاره، مشاوران و تحلیل بازار در فاز ۲ اضافه می‌شوند.
          </p>
          <p className="text-sm text-brown-500">امروز: {formatJalali(new Date(), { style: "weekday" })}</p>
          <ButtonLink href="/design-system" variant="secondary">مشاهده‌ی سیستم طراحی</ButtonLink>
        </Card>
      </Container>
    </>
  );
}
