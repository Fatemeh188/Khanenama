"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export interface UploaderImage { id: string; url: string }
const MAX_MB = 4;

export function ImageUploader({ propertyId, images, enabled, max = 10 }: { propertyId: string; images: UploaderImage[]; enabled: boolean; max?: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setMsg(null);
    let n = images.length;
    for (const file of Array.from(files)) {
      if (n >= max) { setMsg(`حداکثر ${max} تصویر مجاز است.`); break; }
      if (file.size > MAX_MB * 1024 * 1024) { setMsg(`«${file.name}» بزرگ‌تر از ${MAX_MB} مگابایت است.`); continue; }
      const fd = new FormData(); fd.append("file", file);
      try {
        const res = await fetch(`/api/properties/${propertyId}/images`, { method: "POST", body: fd, credentials: "same-origin" });
        const data = (await res.json()) as { ok: boolean; error?: string };
        if (!res.ok || !data.ok) { setMsg(data.error ?? "آپلود انجام نشد."); continue; }
        n += 1;
      } catch { setMsg("ارتباط با سرور برقرار نشد."); break; }
    }
    setBusy(false);
    router.refresh();
  }

  async function remove(id: string) {
    setBusy(true); setMsg(null);
    const res = await fetch(`/api/properties/${propertyId}/images/${id}`, { method: "DELETE", credentials: "same-origin" }).catch(() => null);
    if (!res?.ok) setMsg("حذف تصویر انجام نشد.");
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {!enabled && <p role="alert" className="rounded-[var(--radius-control)] bg-gold-500/10 p-3 text-sm">آپلود تصویر در این محیط فعال نیست (فضای ذخیره‌سازی R2 تنظیم نشده است).</p>}
      {images.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((img, i) => (
            <li key={img.id} className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-control)] border border-sand-300">
              <Image src={img.url} alt={`تصویر ${i + 1}`} fill sizes="25vw" className="object-cover" />
              {i === 0 && <span className="absolute start-1 top-1 rounded bg-brown-700 px-2 py-0.5 text-xs text-on-brand">تصویر اصلی</span>}
              <button type="button" onClick={() => remove(img.id)} disabled={busy} aria-label={`حذف تصویر ${i + 1}`} className="absolute end-1 top-1 rounded bg-cream-50/90 px-2 py-0.5 text-xs font-semibold text-danger-600 hover:bg-cream-50">حذف</button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label className={`inline-flex h-11 cursor-pointer items-center rounded-[var(--radius-control)] bg-sand-300/60 px-5 text-sm font-semibold text-ink-800 hover:bg-sand-300 ${!enabled || busy ? "pointer-events-none opacity-50" : ""}`}>
          {busy ? "در حال آپلود…" : "افزودن تصویر"}
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={!enabled || busy} onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
        </label>
        <span className="text-xs text-ink-500">JPG، PNG یا WebP · حداکثر {MAX_MB} مگابایت · تا {max} تصویر · متادیتا (مثل GPS) حذف می‌شود</span>
      </div>
      {msg && <p role="alert" className="text-sm text-danger-600">{msg}</p>}
    </div>
  );
}
