import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { DemoNotice } from "@/components/listing/DemoNotice";
import { isLiveData } from "@/modules/property/container";
import { loadPricedListings } from "@/modules/pricing/source";
import { neighborhoodReport } from "@/modules/pricing/neighborhood";
import { MIN_BUCKET } from "@/modules/pricing/market";
import { getNeighborhood } from "@/data/neighborhoods";
import { KIND_LABEL } from "@/data/demo/types";
import { formatArea, formatNumber, formatTomanShort } from "@/lib/format/number";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ name: string }> };

const decode = (s: string) => { try { return decodeURIComponent(s); } catch { return ""; } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const name = decode((await params).name);
  return getNeighborhood(name) ? { title: `گزارش محله‌ی ${name}`, description: `قیمت و آگهی‌های محله‌ی ${name}` } : { title: "محله پیدا نشد" };
}

export default async function NeighborhoodPage({ params }: Props) {
  const name = decode((await params).name);
  const info = getNeighborhood(name); // فقط محله‌های شناخته‌شده؛ ورودی دلخواه به صفحه راه نمی‌یابد
  if (!info) notFound();
  const r = neighborhoodReport(await loadPricedListings(), info.name);
  const none = <span className="text-ink-500">داده‌ی کافی نیست (کمتر از {formatNumber(MIN_BUCKET, 0)} آگهی)</span>;
  const rows: Array<[string, ReactNode]> = [
    ["آگهی فروش", formatNumber(r.saleCount, 0)],
    ["میانه‌ی قیمت هر متر (فروش)", r.medianSalePpm2 ? formatTomanShort(r.medianSalePpm2) : none],
    ["میانه‌ی قیمت فروش", r.medianSalePrice ? formatTomanShort(r.medianSalePrice) : none],
    ["نسبت به میانه‌ی شهر", r.vsCityRatio !== null ? `${formatNumber(r.vsCityRatio, 2)} برابر` : none],
    ["آگهی اجاره / رهن کامل", `${formatNumber(r.rentCount, 0)} / ${formatNumber(r.fullDepositCount, 0)}`],
    ["میانه‌ی اجاره‌ی ماهانه", r.medianRent ? formatTomanShort(r.medianRent) : none],
    ["میانه‌ی رهن کامل", r.medianFullDeposit ? formatTomanShort(r.medianFullDeposit) : none],
    ["میانه‌ی متراژ", r.medianArea ? formatArea(r.medianArea) : none],
  ];
  const q = encodeURIComponent(info.name);
  return (
    <>
      <PageHero title={`محله‌ی ${info.name}`} subtitle={`منطقه‌ی ${formatNumber(info.district, 0)} تهران`} />
      <Container className="flex flex-col gap-6 py-8">
        {!isLiveData() && <DemoNotice />}
        <Card className="p-6">
          <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-sand-300/50 pb-2 text-sm"><dt className="text-ink-500">{k}</dt><dd className="font-bold">{v}</dd></div>)}
          </dl>
          {r.kinds.length > 0 && <p className="mt-4 text-sm text-ink-800/80">ترکیب آگهی‌ها: {r.kinds.map((k) => `${KIND_LABEL[k.kind]} (${formatNumber(k.count, 0)})`).join("، ")}</p>}
          <p className="mt-4 text-xs leading-6 text-ink-500">اعداد از قیمت‌های درخواستی آگهی‌های هم‌اکنون منتشرشده در همین سایت محاسبه می‌شود؛ قیمت معامله‌ی واقعی نیست. گروه‌های کمتر از {formatNumber(MIN_BUCKET, 0)} آگهی نمایش داده نمی‌شود.</p>
        </Card>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href={`/buy?neighborhood=${q}`}>آگهی‌های خرید این محله</ButtonLink>
          <ButtonLink href={`/rent?neighborhood=${q}`} variant="secondary">آگهی‌های اجاره</ButtonLink>
          <Link href="/market" className="self-center text-sm underline">تحلیل کلی بازار</Link>
        </div>
      </Container>
    </>
  );
}
