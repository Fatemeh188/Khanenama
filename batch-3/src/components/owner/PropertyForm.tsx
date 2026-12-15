"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { LocationPicker, type LatLng } from "./LocationPicker";
import { PriceHint } from "./PriceHint";
import { NEIGHBORHOOD_INFO, getNeighborhood } from "@/data/neighborhoods";
import { AMENITY_LABEL, KIND_LABEL, TRANSACTION_LABEL, type Amenity } from "@/data/demo/types";

export interface FormValues {
  title: string; description: string; kind: string; transaction: string; neighborhood: string; address: string; videoUrl: string;
  area: string; bedrooms: string; floor: string; totalFloors: string; age: string; price: string; deposit: string; monthlyRent: string;
  amenities: Amenity[]; lat: number | null; lng: number | null;
}

export const EMPTY_FORM: FormValues = {
  title: "", description: "", kind: "apartment", transaction: "SALE", neighborhood: NEIGHBORHOOD_INFO[0]!.name, address: "", videoUrl: "",
  area: "", bedrooms: "", floor: "", totalFloors: "", age: "", price: "", deposit: "", monthlyRent: "", amenities: [], lat: null, lng: null,
};

/** فرم ثبت/ویرایش آگهی. اعتبارسنجی نهایی همیشه روی سرور است؛ پیام‌های فیلد از پاسخ سرور نمایش داده می‌شود. */
export function PropertyForm({ propertyId, initial = EMPTY_FORM }: { propertyId?: string; initial?: FormValues }) {
  const router = useRouter();
  const [v, setV] = useState<FormValues>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof FormValues>(k: K, val: FormValues[K]) => setV((s) => ({ ...s, [k]: val }));
  const nb = getNeighborhood(v.neighborhood);
  const center = useMemo<LatLng>(() => ({ lat: nb?.lat ?? 35.7, lng: nb?.lng ?? 51.4 }), [nb]);
  const err = (k: string) => errors[k];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErrors({}); setMsg(null);
    try {
      const res = await fetch(propertyId ? `/api/properties/${propertyId}` : "/api/properties", {
        method: propertyId ? "PATCH" : "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(v),
      });
      const data = (await res.json()) as { ok: boolean; id?: string; error?: string; fields?: Record<string, string> };
      if (!res.ok || !data.ok) { setErrors(data.fields ?? {}); setMsg(data.error ?? "ثبت انجام نشد."); return; }
      if (propertyId) { setMsg("تغییرات ذخیره شد."); router.refresh(); }
      else router.push(`/properties/${data.id}/edit`);
    } catch { setMsg("ارتباط با سرور برقرار نشد."); } finally { setBusy(false); }
  }

  const num = (k: keyof FormValues, label: string, hint?: string) => (
    <Field label={label} htmlFor={`f-${k}`} error={err(k)} hint={hint}>
      <Input id={`f-${k}`} inputMode="numeric" autoComplete="off" value={String(v[k] ?? "")} onChange={(e) => set(k, e.target.value as never)} aria-invalid={!!err(k)} />
    </Field>
  );

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <Field label="عنوان آگهی" htmlFor="f-title" error={err("title")}><Input id="f-title" value={v.title} maxLength={100} onChange={(e) => set("title", e.target.value)} aria-invalid={!!err("title")} /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="نوع معامله" htmlFor="f-transaction" error={err("transaction")}>
          <Select id="f-transaction" value={v.transaction} onChange={(e) => set("transaction", e.target.value)}>{Object.entries(TRANSACTION_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
        </Field>
        <Field label="نوع ملک" htmlFor="f-kind" error={err("kind")}>
          <Select id="f-kind" value={v.kind} onChange={(e) => set("kind", e.target.value)}>{Object.entries(KIND_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
        </Field>
        <Field label="محله" htmlFor="f-neighborhood" error={err("neighborhood")}>
          <Select id="f-neighborhood" value={v.neighborhood} onChange={(e) => setV((s) => ({ ...s, neighborhood: e.target.value, lat: null, lng: null }))}>{NEIGHBORHOOD_INFO.map((n) => <option key={n.name} value={n.name}>{n.name}</option>)}</Select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {num("area", "متراژ (متر مربع)")}
        {num("bedrooms", "اتاق خواب")}
        {num("age", "سن بنا (سال)")}
        {num("floor", "طبقه", "اختیاری")}
        {num("totalFloors", "تعداد طبقات", "اختیاری")}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {v.transaction === "SALE" && num("price", "قیمت (تومان)", "مثلاً ۸٬۵۰۰٬۰۰۰٬۰۰۰")}
        {v.transaction !== "SALE" && num("deposit", v.transaction === "RENT" ? "ودیعه (تومان)" : "مبلغ رهن (تومان)")}
        {v.transaction === "RENT" && num("monthlyRent", "اجاره‌ی ماهانه (تومان)")}
      </div>

      <PriceHint values={{ transaction: v.transaction, kind: v.kind, neighborhood: v.neighborhood, area: v.area, bedrooms: v.bedrooms, age: v.age, price: v.price, deposit: v.deposit, monthlyRent: v.monthlyRent }} />

      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-ink-800">امکانات</legend>
        <div className="flex flex-wrap gap-3">
          {(Object.keys(AMENITY_LABEL) as Amenity[]).map((a) => (
            <label key={a} className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-control)] border border-sand-300 bg-cream-100 px-3 py-2 text-sm has-[:checked]:border-brown-700 has-[:checked]:bg-sand-300/50">
              <input type="checkbox" className="h-4 w-4 accent-brown-700" checked={v.amenities.includes(a)} onChange={(e) => set("amenities", e.target.checked ? [...v.amenities, a] : v.amenities.filter((x) => x !== a))} />
              {AMENITY_LABEL[a]}
            </label>
          ))}
        </div>
      </fieldset>

      <Field label="توضیحات" htmlFor="f-description" error={err("description")}>
        <textarea id="f-description" rows={6} maxLength={2000} value={v.description} onChange={(e) => set("description", e.target.value)} aria-invalid={!!err("description")}
          className="w-full rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 p-4 text-sm leading-7 focus:border-brown-500" />
      </Field>

      <fieldset className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-sand-300/70 p-4">
        <legend className="px-2 text-sm font-extrabold">موقعیت ملک</legend>
        <p className="text-sm leading-7 text-ink-800/80">برای ثبت موقعیت دقیق روی نقشه کلیک کنید (اختیاری؛ پیش‌فرض مرکز محله). <b>آدرس و مکان دقیق عمومی نمی‌شود</b> — کاربران فقط محدوده‌ی تقریبی (حدود ۲۰۰ متر) را می‌بینند.</p>
        <LocationPicker center={center} value={v.lat != null && v.lng != null ? { lat: v.lat, lng: v.lng } : null} onChange={(p) => setV((s) => ({ ...s, lat: p.lat, lng: p.lng }))} />
        {err("location") && <p role="alert" className="text-xs text-danger-600">{err("location")}</p>}
        <Field label="لینک ویدیو (اختیاری؛ آپارات، یوتیوب یا ویمئو)" htmlFor="f-video" error={err("videoUrl")}><Input id="f-video" dir="ltr" inputMode="url" value={v.videoUrl} maxLength={300} onChange={(e) => set("videoUrl", e.target.value)} placeholder="https://www.aparat.com/v/..." /></Field>
        <Field label="آدرس (خصوصی، فقط برای شما و ناظر)" htmlFor="f-address" error={err("address")}><Input id="f-address" value={v.address} maxLength={200} onChange={(e) => set("address", e.target.value)} /></Field>
      </fieldset>

      {msg && <p role="status" className={Object.keys(errors).length || msg.includes("نشد") ? "text-sm text-danger-600" : "text-sm text-ink-800"}>{msg}</p>}
      <div><Button type="submit" size="lg" disabled={busy}>{busy ? "در حال ذخیره…" : propertyId ? "ذخیره‌ی تغییرات" : "ثبت پیش‌نویس و ادامه"}</Button></div>
    </form>
  );
}
