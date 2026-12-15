import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Card, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { ProfileForm } from "@/components/auth/ProfileForm";
import Link from "next/link";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { getCurrentUser } from "@/modules/auth/current-user";
import { ROLE_LABEL } from "@/modules/rbac/permissions";
import { formatIranMobile } from "@/lib/format/phone";
import { formatJalali } from "@/lib/date/jalali";

export const metadata: Metadata = { title: "حساب من", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");

  return (
    <Container className="flex flex-col gap-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">{user.name ? `سلام، ${user.name}` : "حساب من"}</h1>
        <LogoutButton />
      </div>

      <Card className="flex flex-col gap-4 p-6">
        <CardTitle icon={<Icon name="user" size={20} />}>مشخصات</CardTitle>
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div><dt className="text-ink-500">شماره موبایل</dt><dd className="mt-1 font-bold"><bdi>{formatIranMobile(user.phone)}</bdi></dd></div>
          <div><dt className="text-ink-500">عضویت از</dt><dd className="mt-1 font-bold">{formatJalali(user.createdAt)}</dd></div>
          <div><dt className="text-ink-500">نقش‌ها</dt><dd className="mt-1 flex flex-wrap gap-1.5">{user.roles.map((r) => <Badge key={r} tone="neutral">{ROLE_LABEL[r]}</Badge>)}</dd></div>
        </dl>
      </Card>

      <Card className="p-6">
        <CardTitle>ویرایش پروفایل</CardTitle>
        <div className="mt-4"><ProfileForm initialName={user.name ?? ""} /></div>
      </Card>

      <Card className="p-6">
        <CardTitle>آگهی‌ها</CardTitle>
        <ul className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
          <li><Link href="/dashboard" className="inline-flex h-10 items-center rounded-[var(--radius-control)] bg-sand-300/60 px-4 hover:bg-sand-300">داشبورد</Link></li>
          <li><Link href="/account/properties" className="inline-flex h-10 items-center rounded-[var(--radius-control)] bg-sand-300/60 px-4 hover:bg-sand-300">آگهی‌های من</Link></li>
          <li><Link href="/account/favorites" className="inline-flex h-10 items-center rounded-[var(--radius-control)] bg-sand-300/60 px-4 hover:bg-sand-300">علاقه‌مندی‌ها</Link></li>
          <li><Link href="/properties/new" className="inline-flex h-10 items-center rounded-[var(--radius-control)] bg-brown-700 px-4 text-on-brand hover:bg-brown-800">ثبت آگهی جدید</Link></li>
        </ul>
      </Card>

      <p className="text-sm text-ink-500">بررسی‌های قیمت در فاز ۶ اضافه می‌شوند.</p>
    </Container>
  );
}
