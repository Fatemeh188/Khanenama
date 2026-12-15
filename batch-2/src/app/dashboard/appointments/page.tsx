import type { Metadata } from "next";
import { AppointmentList } from "@/components/dashboard/AppointmentList";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getAppointmentService } from "@/modules/appointment/container";
import { can } from "@/modules/rbac/permissions";

export const metadata: Metadata = { title: "درخواست‌های بازدید" };

export default async function AppointmentsPage() {
  const user = (await getCurrentUser())!; // layout ورود را تضمین می‌کند
  const { asRequester, asOwner } = await (await getAppointmentService()).listMine(user);
  return (
    <>
      <h1 className="text-2xl font-extrabold">درخواست‌های بازدید</h1>
      {can(user, "appointment:manage-own") && (
        <section aria-labelledby="incoming" className="flex flex-col gap-3">
          <h2 id="incoming" className="text-lg font-extrabold">درخواست‌های دریافتی برای آگهی‌های شما</h2>
          <AppointmentList items={asOwner} empty="درخواستی دریافت نکرده‌اید." />
        </section>
      )}
      <section aria-labelledby="mine" className="flex flex-col gap-3">
        <h2 id="mine" className="text-lg font-extrabold">درخواست‌های من</h2>
        <AppointmentList items={asRequester} empty="هنوز بازدیدی رزرو نکرده‌اید. از صفحه‌ی هر آگهی می‌توانید زمان بازدید رزرو کنید." />
      </section>
    </>
  );
}
