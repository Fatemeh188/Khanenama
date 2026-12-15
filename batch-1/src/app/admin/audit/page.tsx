import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { getCurrentUser } from "@/modules/auth/current-user";
import { getAuditService } from "@/modules/audit/container";
import { AUDIT_ACTIONS, AUDIT_ACTION_LABEL } from "@/modules/audit/types";
import { formatJalali } from "@/lib/date/jalali";
import { formatNumber } from "@/lib/format/number";

export const metadata: Metadata = { title: "دفتر رویدادها" };
type SP = { action?: string; actor?: string; target?: string; page?: string };

export default async function AuditPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const user = (await getCurrentUser())!;
  const action = AUDIT_ACTIONS.find((a) => a === sp.action);
  const r = await (await getAuditService()).list(user, { action, actorId: sp.actor?.slice(0, 64) || undefined, targetId: sp.target?.slice(0, 64) || undefined }, Number(sp.page) || 1, 50);
  const pages = Math.max(Math.ceil(r.total / r.pageSize), 1);
  const href = (p: number) => { const u = new URLSearchParams(); if (action) u.set("action", action); if (sp.actor) u.set("actor", sp.actor); if (sp.target) u.set("target", sp.target); u.set("page", String(p)); return `/admin/audit?${u}`; };
  return (
    <>
      <h1 className="text-2xl font-extrabold">دفتر رویدادها ({formatNumber(r.total, 0)})</h1>
      <p className="text-sm text-ink-700/80">فقط‌افزودنی: سابقه‌ها قابل ویرایش یا حذف نیستند.</p>
      <form method="get" className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-xs">اقدام<select name="action" defaultValue={action ?? ""} className="rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 px-3 py-2 text-sm"><option value="">همه</option>{AUDIT_ACTIONS.map((a) => <option key={a} value={a}>{AUDIT_ACTION_LABEL[a]}</option>)}</select></label>
        <label className="flex flex-col gap-1 text-xs">شناسه‌ی عامل<input name="actor" defaultValue={sp.actor ?? ""} maxLength={64} dir="ltr" className="rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 px-3 py-2 text-sm" /></label>
        <label className="flex flex-col gap-1 text-xs">شناسه‌ی هدف<input name="target" defaultValue={sp.target ?? ""} maxLength={64} dir="ltr" className="rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 px-3 py-2 text-sm" /></label>
        <button className="rounded-[var(--radius-control)] bg-brown-700 px-4 py-2 text-sm font-semibold text-on-brand">اعمال</button>
      </form>
      {r.items.length === 0 ? <Card className="p-8 text-center">رویدادی ثبت نشده است.</Card> : (
        <ul className="flex flex-col gap-2">
          {r.items.map((e) => (
            <li key={e.id}>
              <Card className="flex flex-col gap-1 p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="neutral">{AUDIT_ACTION_LABEL[e.action]}</Badge>
                  <time dateTime={e.createdAt.toISOString()} className="text-xs text-ink-500">{formatJalali(e.createdAt, { time: true })}</time>
                </div>
                <p className="text-xs text-ink-700/80">عامل: <span dir="ltr">{e.actorId}</span> ({e.actorRoles}) · هدف: <span dir="ltr">{e.targetType}/{e.targetId}</span></p>
                {Object.keys(e.meta).length > 0 && <p className="text-xs">{Object.entries(e.meta).filter(([, v]) => v !== null && v !== "").map(([k, v]) => `${k}: ${String(v)}`).join(" · ")}</p>}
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
