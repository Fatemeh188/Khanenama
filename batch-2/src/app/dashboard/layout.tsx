import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { DashboardNav } from "@/components/dashboard/DashboardNav";
import { getCurrentUser } from "@/modules/auth/current-user";
import { can } from "@/modules/rbac/permissions";
import { getNotificationService } from "@/modules/appointment/container";

export const metadata: Metadata = { title: { default: "داشبورد", template: "%s | داشبورد خانه‌نما" }, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  const unread = await (await getNotificationService()).unreadCount(user.id);
  return (
    <Container className="grid gap-6 py-8 lg:grid-cols-[15rem_1fr]">
      <aside><DashboardNav unread={unread} isModerator={can(user, "property:moderate") || can(user, "report:handle") || can(user, "agent:verify")} isAdmin={can(user, "user:manage")} /></aside>
      <div className="flex min-w-0 flex-col gap-6">{children}</div>
    </Container>
  );
}
