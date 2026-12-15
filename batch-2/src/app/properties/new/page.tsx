import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { Card } from "@/components/ui/Card";
import { PropertyForm } from "@/components/owner/PropertyForm";
import { BecomeOwnerButton } from "@/components/owner/BecomeOwnerButton";
import { getCurrentUser } from "@/modules/auth/current-user";
import { isLiveData } from "@/modules/property/container";
import { can } from "@/modules/rbac/permissions";

export const metadata: Metadata = { title: "ثبت آگهی", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function NewPropertyPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/properties/new");
  return (
    <Container className="flex max-w-3xl flex-col gap-6 py-10">
      <h1 className="text-2xl font-extrabold">ثبت آگهی جدید</h1>
      {!isLiveData() ? (
        <Card className="p-6 text-sm leading-7">ثبت آگهی نیازمند پایگاه‌داده است و در این محیط (حالت نمایشی، بدون <code dir="ltr">DATABASE_URL</code>) غیرفعال است.</Card>
      ) : !can(user, "property:create") ? (
        <Card className="flex flex-col gap-4 p-6">
          <p className="text-sm leading-7">برای ثبت آگهی باید نقش «مالک» را فعال کنید. آگهی شما پیش از انتشار توسط ناظر بررسی می‌شود.</p>
          <BecomeOwnerButton />
        </Card>
      ) : (
        <Card className="p-6"><PropertyForm /></Card>
      )}
    </Container>
  );
}
