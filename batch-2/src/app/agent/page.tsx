import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Card, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { DemoNotice } from "@/components/listing/DemoNotice";
import { AgentApplyForm, EMPTY_AGENT_FORM, type AgentFormValues } from "@/components/agent/AgentApplyForm";
import { getCurrentUser } from "@/modules/auth/current-user";
import { isLiveData } from "@/modules/property/container";
import { getAgentService } from "@/modules/moderation-container";
import { AGENT_STATUS_LABEL } from "@/modules/agent/types";
import { formatNumber } from "@/lib/format/number";

export const metadata: Metadata = { title: "پنل مشاور", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AgentPanelPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/agent");
  const live = isLiveData();
  const profile = live ? await (await getAgentService()).getMine(user) : null;
  const initial: AgentFormValues = profile
    ? { displayName: profile.displayName, agency: profile.agency ?? "", bio: profile.bio, experienceYears: String(profile.experienceYears), neighborhoods: profile.neighborhoods, services: profile.services, licenseNo: profile.licenseNo }
    : EMPTY_AGENT_FORM;
  const verified = profile?.status === "VERIFIED";

  return (
    <Container className="flex max-w-3xl flex-col gap-6 py-10">
      <h1 className="text-2xl font-extrabold">پنل مشاور</h1>
      {!live && <DemoNotice>ثبت درخواست مشاور به پایگاه‌داده نیاز دارد و در حالت نمایشی غیرفعال است.</DemoNotice>}

      {profile && (
        <Card className="flex flex-col gap-3 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>وضعیت درخواست</CardTitle>
            <Badge tone={verified ? "success" : profile.status === "REJECTED" ? "neutral" : "featured"}>{AGENT_STATUS_LABEL[profile.status]}</Badge>
          </div>
          {profile.status === "PENDING" && <p className="text-sm leading-7">درخواست شما در صف بررسی ناظر است. پس از تأیید به شما اعلان داده می‌شود.</p>}
          {profile.status === "REJECTED" && <p role="status" className="text-sm leading-7"><b>دلیل رد:</b> {profile.reviewNote} — می‌توانید اطلاعات را اصلاح و دوباره ارسال کنید.</p>}
          {verified && (
            <>
              <p className="text-sm leading-7">پروفایل شما تأیید شده و در فهرست مشاوران عمومی است. می‌توانید آگهی ثبت کنید و درخواست‌های بازدید را مدیریت کنید.</p>
              <div className="flex flex-wrap gap-3">
                <ButtonLink href={`/agents/${profile.id}`} variant="soft">مشاهده‌ی پروفایل عمومی</ButtonLink>
                <ButtonLink href="/properties/new">ثبت آگهی جدید</ButtonLink>
                <ButtonLink href="/account/properties" variant="secondary">آگهی‌های من</ButtonLink>
                <ButtonLink href="/dashboard/appointments" variant="secondary">درخواست‌های بازدید</ButtonLink>
              </div>
              <p className="text-xs text-ink-500">تغییر نام نمایشی یا شماره‌ی پروانه، پروفایل را تا تأیید مجدد از فهرست عمومی خارج می‌کند.</p>
            </>
          )}
        </Card>
      )}

      {live && (
        <Card className="p-6">
          <CardTitle>{profile ? "ویرایش اطلاعات" : "درخواست مشاور شدن"}</CardTitle>
          {!profile && <p className="my-3 text-sm leading-7 text-ink-800/80">اطلاعات حرفه‌ای خود را ثبت کنید. نقش «مشاور» فقط پس از بررسی و تأیید ناظر فعال می‌شود.</p>}
          <div className="mt-4"><AgentApplyForm initial={initial} submitLabel={profile ? "ذخیره و ارسال" : "ارسال درخواست"} /></div>
          {profile && <p className="mt-3 text-xs text-ink-500">سابقه: {formatNumber(profile.experienceYears, 0)} سال · <Link href="/agents" className="underline">فهرست مشاوران</Link></p>}
        </Card>
      )}
    </Container>
  );
}
