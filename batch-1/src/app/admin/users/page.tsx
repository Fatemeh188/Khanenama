import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { UserActions } from "@/components/admin/UserActions";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getAdminService } from "@/modules/admin/container";
import { ROLES, type Role } from "@/modules/auth/types";
import { formatJalali } from "@/lib/date/jalali";
import { formatNumber } from "@/lib/format/number";

export const metadata: Metadata = { title: "کاربران و نقش‌ها" };
const ROLE_FA: Record<string, string> = { USER: "کاربر", OWNER: "مالک", AGENT: "مشاور", MODERATOR: "ناظر", ADMIN: "مدیر" };

type SP = { q?: string; role?: string; status?: string; page?: string };

export default async function AdminUsers({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const user = (await getCurrentUser())!;
  const role = ROLES.find((r) => r === sp.role) as Role | undefined;
  const status = sp.status === "ACTIVE" || sp.status === "SUSPENDED" ? sp.status : undefined;
  const r = await (await getAdminService()).listUsers(user, { search: sp.q, role, status, page: Number(sp.page) || 1 });
  const pages = Math.max(Math.ceil(r.total / r.pageSize), 1);
  const href = (p: number) => { const u = new URLSearchParams(); if (sp.q) u.set("q", sp.q); if (role) u.set("role", role); if (status) u.set("status", status); u.set("page", String(p)); return `/admin/users?${u}`; };
  return (
    <>
      <h1 className="text-2xl font-extrabold">کاربران ({formatNumber(r.total, 0)})</h1>
      <form method="get" className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-xs">جست‌وجو (نام یا ۴ رقم موبایل)<input name="q" defaultValue={sp.q ?? ""} maxLength={40} className="rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 px-3 py-2 text-sm" /></label>
        <label className="flex flex-col gap-1 text-xs">نقش<select name="role" defaultValue={role ?? ""} className="rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 px-3 py-2 text-sm"><option value="">همه</option>{ROLES.map((x) => <option key={x} value={x}>{ROLE_FA[x]}</option>)}</select></label>
        <label className="flex flex-col gap-1 text-xs">وضعیت<select name="status" defaultValue={status ?? ""} className="rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 px-3 py-2 text-sm"><option value="">همه</option><option value="ACTIVE">فعال</option><option value="SUSPENDED">معلق</option></select></label>
        <button className="rounded-[var(--radius-control)] bg-brown-700 px-4 py-2 text-sm font-semibold text-on-brand">اعمال</button>
      </form>
      {r.users.length === 0 ? <Card className="p-8 text-center">کاربری پیدا نشد.</Card> : (
        <ul className="flex flex-col gap-3">
          {r.users.map((u) => (
            <li key={u.id}>
              <Card className="flex flex-col gap-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-col"><span className="font-extrabold">{u.name ?? "بدون نام"}{u.isSelf && " (شما)"}</span><span dir="ltr" className="text-start text-xs text-ink-500">{u.maskedPhone}</span></div>
                  <div className="flex flex-wrap items-center gap-2">
                    {u.roles.map((x) => <Badge key={x} tone={x === "ADMIN" ? "featured" : "neutral"}>{ROLE_FA[x]}</Badge>)}
                    {u.status === "SUSPENDED" && <Badge tone="featured">معلق</Badge>}
                    <time dateTime={u.createdAt.toISOString()} className="text-xs text-ink-500">عضویت: {formatJalali(u.createdAt)}</time>
                  </div>
                </div>
                {u.isSelf || u.protectedAccount ? <p className="text-xs text-ink-700/80">حساب مدیر از این پنل قابل تغییر نیست.</p> : <UserActions userId={u.id} status={u.status} roles={u.roles} />}
              </Card>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && <nav aria-label="صفحه‌بندی" className="flex items-center justify-center gap-3 text-sm">
        {r.page > 1 && <Link href={href(r.page - 1)} className="underline">قبلی</Link>}
        <span>{formatNumber(r.page, 0)} از {formatNumber(pages, 0)}</span>
        {r.page < pages && <Link href={href(r.page + 1)} className="underline">بعدی</Link>}
      </nav>}
    </>
  );
}
