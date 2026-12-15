import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { getCurrentUser } from "@/modules/auth/current-user";
import { can } from "@/modules/rbac/permissions";

export const metadata: Metadata = { title: { default: "پنل مدیر", template: "%s | پنل مدیر" }, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  // بررسی سمت سرور؛ ناظر بدون نقش ADMIN دسترسی ندارد
  if (!can(user, "user:manage")) redirect("/account");
  const tabs = [
    { href: "/admin", label: "نمای کلی" },
    { href: "/admin/users", label: "کاربران و نقش‌ها" },
    can(user, "audit:read") && { href: "/admin/audit", label: "دفتر رویدادها" },
  ].filter(Boolean) as Array<{ href: string; label: string }>;
  return (
    <Container className="flex flex-col gap-6 py-8">
      <nav aria-label="پنل مدیر" className="flex flex-wrap gap-2">
        {tabs.map((t) => <Link key={t.href} href={t.href} className="rounded-full border border-sand-300 bg-cream-50 px-4 py-2 text-sm font-semibold hover:bg-cream-200">{t.label}</Link>)}
      </nav>
      {children}
    </Container>
  );
}
