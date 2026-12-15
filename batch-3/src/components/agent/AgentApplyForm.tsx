"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { NEIGHBORHOOD_INFO } from "@/data/neighborhoods";
import { AGENT_SERVICES, type AgentService } from "@/modules/agent/types";

const SERVICE_LABEL: Record<AgentService, string> = { sale: "خرید و فروش", rent: "اجاره و رهن", invest: "سرمایه‌گذاری" };

export interface AgentFormValues { displayName: string; agency: string; bio: string; experienceYears: string; neighborhoods: string[]; services: AgentService[]; licenseNo: string }
export const EMPTY_AGENT_FORM: AgentFormValues = { displayName: "", agency: "", bio: "", experienceYears: "", neighborhoods: [], services: [], licenseNo: "" };

/** فرم درخواست/ویرایش مشاور. اعتبارسنجی نهایی و اعطای نقش فقط سروری و پس از تأیید ناظر است. */
export function AgentApplyForm({ initial = EMPTY_AGENT_FORM, submitLabel }: { initial?: AgentFormValues; submitLabel: string }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const toggle = <T extends string>(list: T[], x: T) => (list.includes(x) ? list.filter((i) => i !== x) : [...list, x]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErrors({}); setMsg(null);
    try {
      const res = await fetch("/api/agent/apply", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(v) });
      const data = (await res.json()) as { ok: boolean; error?: string; fields?: Record<string, string> };
      if (!res.ok || !data.ok) { setErrors(data.fields ?? {}); setMsg(data.error ?? "ثبت انجام نشد."); return; }
      router.refresh();
    } catch { setMsg("ارتباط با سرور برقرار نشد."); } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="نام نمایشی" htmlFor="ag-name" error={errors.displayName}><Input id="ag-name" value={v.displayName} maxLength={60} onChange={(e) => setV({ ...v, displayName: e.target.value })} /></Field>
        <Field label="آژانس (اختیاری)" htmlFor="ag-agency" error={errors.agency}><Input id="ag-agency" value={v.agency} maxLength={60} onChange={(e) => setV({ ...v, agency: e.target.value })} /></Field>
        <Field label="سابقه (سال)" htmlFor="ag-exp" error={errors.experienceYears}><Input id="ag-exp" inputMode="numeric" value={v.experienceYears} onChange={(e) => setV({ ...v, experienceYears: e.target.value })} /></Field>
        <Field label="شماره‌ی پروانه / کد صنفی" htmlFor="ag-lic" error={errors.licenseNo} hint="خصوصی است؛ فقط ناظر می‌بیند و در پروفایل عمومی نمایش داده نمی‌شود."><Input id="ag-lic" dir="ltr" value={v.licenseNo} maxLength={30} onChange={(e) => setV({ ...v, licenseNo: e.target.value })} className="text-start" /></Field>
      </div>
      <Field label="معرفی" htmlFor="ag-bio" error={errors.bio}>
        <textarea id="ag-bio" rows={4} maxLength={600} value={v.bio} onChange={(e) => setV({ ...v, bio: e.target.value })} className="w-full rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 p-3 text-sm leading-7" />
      </Field>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">محله‌های فعالیت (۱ تا ۵)</legend>
        <div className="flex flex-wrap gap-2">
          {NEIGHBORHOOD_INFO.map((n) => (
            <label key={n.name} className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-control)] border border-sand-300 bg-cream-100 px-3 py-1.5 text-sm has-[:checked]:border-brown-700 has-[:checked]:bg-sand-300/50">
              <input type="checkbox" className="accent-brown-700" checked={v.neighborhoods.includes(n.name)} onChange={() => setV({ ...v, neighborhoods: toggle(v.neighborhoods, n.name) })} />{n.name}
            </label>
          ))}
        </div>
        {errors.neighborhoods && <p role="alert" className="mt-1 text-xs text-danger-600">{errors.neighborhoods}</p>}
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">خدمات</legend>
        <div className="flex flex-wrap gap-2">
          {AGENT_SERVICES.map((s) => (
            <label key={s} className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-control)] border border-sand-300 bg-cream-100 px-3 py-1.5 text-sm has-[:checked]:border-brown-700 has-[:checked]:bg-sand-300/50">
              <input type="checkbox" className="accent-brown-700" checked={v.services.includes(s)} onChange={() => setV({ ...v, services: toggle(v.services, s) })} />{SERVICE_LABEL[s]}
            </label>
          ))}
        </div>
        {errors.services && <p role="alert" className="mt-1 text-xs text-danger-600">{errors.services}</p>}
      </fieldset>
      {msg && <p role="alert" className="text-sm text-danger-600">{msg}</p>}
      <div><Button type="submit" disabled={busy}>{busy ? "در حال ارسال…" : submitLabel}</Button></div>
    </form>
  );
}
