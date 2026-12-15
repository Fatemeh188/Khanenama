import { logError } from "@/lib/logger";
import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Container";
import { Card, CardTitle } from "@/components/ui/Card";
import { Field, Input, Select } from "@/components/ui/Field";
import { Icon } from "@/components/ui/Icon";
import { DemoNotice } from "@/components/listing/DemoNotice";
import { EvaluationReport } from "@/components/pricing/EvaluationReport";
import { SaveEvaluation } from "@/components/pricing/SaveEvaluation";
import { NEIGHBORHOOD_INFO } from "@/data/neighborhoods";
import { KIND_LABEL, TRANSACTION_LABEL } from "@/data/demo/types";
import { cn } from "@/lib/cn";
import { enforceRateLimit } from "@/lib/rate-limit";
import { HttpError } from "@/lib/http";
import { getCurrentUser } from "@/modules/auth/current-user";
import { isLiveData } from "@/modules/property/container";
import { loadListing } from "@/modules/property/listing-source";
import { parseEvaluationInput, parseListingRef } from "@/modules/pricing/input";
import { getEvaluationService } from "@/modules/pricing/source";
import { toPriced } from "@/modules/pricing/priced";
import type { EvaluationResult, EvaluationSubject } from "@/modules/pricing/types";

export const metadata: Metadata = { title: "بررسی قیمت ملک", description: "ببینید قیمت یک ملک نسبت به آگهی‌های مشابه چگونه است" };
export const dynamic = "force-dynamic";
type Params = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function PriceCheckPage({ searchParams }: { searchParams: Params }) {
  const p = await searchParams;
  const h = await headers();
  const mode = one(p.mode) === "manual" || (!one(p.url) && !one(p.listing) && one(p.area)) ? "manual" : "link";
  const live = isLiveData();
  const user = await getCurrentUser();

  let subject: EvaluationSubject | null = null;
  let result: EvaluationResult | null = null;
  let error: string | null = null;
  let fieldErrors: Record<string, string> = {};
  let saveFields: Record<string, string> | null = null;

  const wantsRun = !!(one(p.url) || one(p.listing) || (mode === "manual" && one(p.area)));
  if (wantsRun) {
    try {
      const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim().slice(0, 64);
      await enforceRateLimit(ip, "price-check", 40, 600, "تعداد بررسی‌ها زیاد است. چند دقیقه بعد دوباره تلاش کنید.");
      const svc = await getEvaluationService();
      if (mode === "manual") {
        const parsed = parseEvaluationInput(p);
        if (parsed.ok) {
          subject = parsed.value;
          saveFields = { transaction: subject.transaction, kind: subject.kind, neighborhood: subject.neighborhood, area: String(subject.area), bedrooms: String(subject.bedrooms), age: String(subject.age), value: String(subject.value / 1_000_000) };
        } else fieldErrors = parsed.errors;
      } else {
        const ref = parseListingRef(one(p.listing) || one(p.url), h.get("host"));
        if (!ref.ok) error = ref.error;
        else {
          const found = await loadListing(ref.id, user);
          const priced = found ? toPriced(found.item) : null;
          if (!found || !priced || (found.property && found.property.status !== "PUBLISHED")) error = "آگهی پیدا نشد یا مبلغ ندارد.";
          else {
            subject = { transaction: priced.transaction, kind: priced.kind, neighborhood: priced.neighborhood, district: priced.district, area: priced.area, bedrooms: priced.bedrooms, age: priced.age, value: priced.value, excludeId: priced.id };
            saveFields = { transaction: subject.transaction, kind: subject.kind, neighborhood: subject.neighborhood, area: String(subject.area), bedrooms: String(subject.bedrooms), age: String(subject.age), value: String(subject.value / 1_000_000) };
          }
        }
      }
      if (subject) result = await svc.evaluate(subject);
    } catch (e) {
      error = e instanceof HttpError ? e.message : "بررسی انجام نشد. دوباره تلاش کنید.";
      if (!(e instanceof HttpError)) logError("price-check", e);
    }
  }

  const tab = (active: boolean) => cn("flex-1 rounded-[var(--radius-control)] px-4 py-2.5 text-center text-sm font-bold", active ? "bg-brown-700 text-on-brand" : "text-ink-800 hover:bg-cream-200");
  const err = (k: string) => fieldErrors[k];
  const dflt = (k: string) => one(p[k]);

  return (
    <>
      <PageHero title="بررسی قیمت ملک" subtitle="مشخصات ملک یا لینک آگهی خانه‌نما را بدهید و قیمت را با آگهی‌های مشابه مقایسه کنید." />
      <Container className="flex flex-col gap-6 py-8">
        {!live && <DemoNotice>مقایسه با آگهی‌های نمایشی انجام می‌شود؛ نتیجه واقعی نیست. با اتصال پایگاه‌داده و ثبت آگهی‌های واقعی، نتیجه واقعی می‌شود.</DemoNotice>}

        <div className="grid gap-6 lg:grid-cols-[24rem_1fr]">
          <Card className="h-fit p-6">
            <CardTitle icon={<Icon name="shield" size={20} />}>اطلاعات ملک</CardTitle>
            <div role="tablist" aria-label="روش ورود اطلاعات" className="mt-4 flex gap-1 rounded-[var(--radius-control)] bg-cream-200 p-1">
              <Link role="tab" aria-selected={mode === "link"} href="/price-check" className={tab(mode === "link")}>از آگهی خانه‌نما</Link>
              <Link role="tab" aria-selected={mode === "manual"} href="/price-check?mode=manual" className={tab(mode === "manual")}>ورود دستی</Link>
            </div>
            <form className="mt-5 flex flex-col gap-4" method="get" action="/price-check">
              {mode === "link" ? (
                <Field label="لینک یا شناسه‌ی آگهی" htmlFor="pc-url" error={error ?? undefined} hint="فقط آگهی‌های خانه‌نما. لینک سایت‌های دیگر خوانده نمی‌شود؛ از «ورود دستی» استفاده کنید.">
                  <Input id="pc-url" name="url" dir="ltr" defaultValue={one(p.url) || one(p.listing)} placeholder="/properties/…" className="text-start" />
                </Field>
              ) : (
                <>
                  <input type="hidden" name="mode" value="manual" />
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="نوع معامله" htmlFor="pc-tr" error={err("transaction")}><Select id="pc-tr" name="transaction" defaultValue={dflt("transaction") || "SALE"}>{Object.entries(TRANSACTION_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
                    <Field label="نوع ملک" htmlFor="pc-kind" error={err("kind")}><Select id="pc-kind" name="kind" defaultValue={dflt("kind") || "apartment"}>{Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
                  </div>
                  <Field label="محله" htmlFor="pc-nb" error={err("neighborhood")}><Select id="pc-nb" name="neighborhood" defaultValue={dflt("neighborhood")}>{NEIGHBORHOOD_INFO.map((n) => <option key={n.name}>{n.name}</option>)}</Select></Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="متراژ (متر)" htmlFor="pc-area" error={err("area")}><Input id="pc-area" name="area" inputMode="numeric" defaultValue={dflt("area")} /></Field>
                    <Field label="اتاق خواب" htmlFor="pc-bed" error={err("bedrooms")}><Input id="pc-bed" name="bedrooms" inputMode="numeric" defaultValue={dflt("bedrooms")} /></Field>
                    <Field label="سن بنا (سال)" htmlFor="pc-age" error={err("age")}><Input id="pc-age" name="age" inputMode="numeric" defaultValue={dflt("age")} /></Field>
                    <Field label="مبلغ (میلیون تومان)" htmlFor="pc-val" error={err("value")} hint="فروش: قیمت کل · اجاره: ماهانه · رهن: مبلغ رهن"><Input id="pc-val" name="value" inputMode="decimal" defaultValue={dflt("value")} /></Field>
                  </div>
                </>
              )}
              <button type="submit" className="inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-brown-700 text-sm font-semibold text-on-brand hover:bg-brown-800"><Icon name="search" size={18} />بررسی قیمت</button>
              {mode === "manual" && error && <p role="alert" className="text-xs text-danger-600">{error}</p>}
            </form>
          </Card>

          <div className="flex flex-col gap-4">
            {subject && result ? (
              <>
                <EvaluationReport subject={subject} result={result} demo={!live} />
                {live && saveFields && <SaveEvaluation fields={saveFields} signedIn={!!user} loginHref={`/login?next=${encodeURIComponent("/price-check")}`} />}
              </>
            ) : (
              <Card className="p-6 text-sm leading-7">
                <h2 className="font-extrabold">چطور کار می‌کند؟</h2>
                <ul className="mt-3 list-disc space-y-1 ps-5 text-ink-800/90">
                  <li>ملک شما با آگهی‌های «هم‌نوع» (هم‌معامله، هم‌نوع ملک، متراژ نزدیک) مقایسه می‌شود؛ ابتدا همان محله، سپس منطقه و در نهایت کل تهران.</li>
                  <li>نتیجه یک «بازه‌ی معمول» است، نه یک عدد قطعی. اگر آگهی مشابه کافی نباشد، «داده‌ی ناکافی» اعلام می‌شود و حدس زده نمی‌شود.</li>
                  <li>قیمت آگهی‌ها قیمت درخواستی است، نه قیمت نهایی معامله؛ سن بنا، طبقه و امکانات در مدل نیست.</li>
                </ul>
              </Card>
            )}
          </div>
        </div>
      </Container>
    </>
  );
}
