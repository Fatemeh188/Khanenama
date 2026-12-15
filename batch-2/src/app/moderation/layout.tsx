import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { getCurrentUser } from "@/modules/auth/current-user";
import { can } from "@/modules/rbac/permissions";

export const metadata: Metadata = { title: { default: "پنل ناظر", template: "%s | پنل ناظر" }, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ModerationLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/moderation");
  // دسترسی در سمت سرور (نه فقط UI). مدیر (ADMIN) عمداً این دسترسی‌ها را ندارد.
  const tabs = [
    can(user, "property:moderate") && { href: "/moderation", label: "صف آگهی‌ها" },
    can(user, "property:moderate") && { href: "/moderation/questions", label: "پرسش‌ها" },
    can(user, "report:handle") && { href: "/moderation/reports", label: "گزارش‌های تخلف" },
    can(user, "agent:verify") && { href: "/moderation/agents", label: "درخواست مشاوران" },
  ].filter(Boolean) as Array<{ href: string; label: string }>;
  if (tabs.length === 0) redirect("/account");
  return (
    <Container className="flex flex-col gap-6 py-8">
      <nav aria-label="پنل ناظر" className="flex flex-wrap gap-2">
        {tabs.map((t) => <Link key={t.href} href={t.href} className="rounded-full border border-sand-300 bg-cream-50 px-4 py-2 text-sm font-semibold hover:bg-cream-200">{t.label}</Link>)}
      </nav>
      {children}
    </Container>
  );
}
