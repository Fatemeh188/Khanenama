import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { DecisionForm } from "@/components/moderation/DecisionForm";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getAgentService } from "@/modules/moderation-container";
import { can } from "@/modules/rbac/permissions";
import { isLiveData } from "@/modules/property/container";
import { formatJalali } from "@/lib/date/jalali";
import { formatNumber } from "@/lib/format/number";

export const metadata: Metadata = { title: "درخواست مشاوران" };

export default async function AgentApplicationsPage() {
  const user = (await getCurrentUser())!;
  if (!can(user, "agent:verify")) redirect("/moderation");
  const items = await (await getAgentService()).listPending(user);
  return (
    <>
      <h1 className="text-2xl font-extrabold">درخواست‌های مشاوری ({formatNumber(items.length, 0)})</h1>
      <p className="text-xs leading-6 text-ink-500">پیش از تأیید، شماره‌ی پروانه را با مرجع صنفی معتبر تطبیق دهید. سامانه این تطبیق را خودکار انجام نمی‌دهد.</p>
      {!isLiveData() ? <Card className="p-6 text-sm">این بخش به پایگاه‌داده نیاز دارد و در حالت نمایشی غیرفعال است.</Card>
        : items.length === 0 ? <Card className="p-8 text-center text-ink-800/80">درخواستی در انتظار نیست.</Card> : (
          <ul className="flex flex-col gap-3">
            {items.map((p) => (
              <li key={p.id}>
                <Card className="flex flex-col gap-3 p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-lg font-extrabold">{p.displayName}{p.agency ? ` — ${p.agency}` : ""}</h2><time dateTime={p.updatedAt.toISOString()} className="text-xs text-ink-500">{formatJalali(p.updatedAt, { time: true })}</time></div>
                  <dl className="grid gap-2 text-sm sm:grid-cols-2">
                    <div><dt className="text-ink-500">شماره‌ی پروانه (خصوصی)</dt><dd className="font-bold" dir="ltr">{p.licenseNo}</dd></div>
                    <div><dt className="text-ink-500">سابقه</dt><dd className="font-bold">{formatNumber(p.experienceYears, 0)} سال</dd></div>
                    <div><dt className="text-ink-500">محله‌ها</dt><dd>{p.neighborhoods.join("، ")}</dd></div>
                    <div><dt className="text-ink-500">خدمات</dt><dd>{p.services.map((s) => ({ sale: "خرید و فروش", rent: "اجاره", invest: "سرمایه‌گذاری" })[s]).join("، ")}</dd></div>
                  </dl>
                  <p className="text-sm leading-7">{p.bio}</p>
                  <DecisionForm endpoint={`/api/moderation/agents/${p.userId}`} options={[{ value: "verify", label: "تأیید مشاور", variant: "primary" }, { value: "reject", label: "رد", needsNote: true, variant: "ghost" }]} />
                </Card>
              </li>
            ))}
          </ul>
        )}
    </>
  );
}
