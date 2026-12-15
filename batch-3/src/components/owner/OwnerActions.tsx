"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

async function call(url: string, method: string) {
  const res = await fetch(url, { method, credentials: "same-origin" });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; fields?: Record<string, string> };
  return { ok: res.ok && !!data.ok, error: data.fields ? Object.values(data.fields)[0] ?? data.error : data.error };
}

/** ارسال برای بررسی و حذف آگهی */
export function OwnerActions({ propertyId, canSubmit }: { propertyId: string; canSubmit: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function submitIt() {
    setBusy(true); setMsg(null);
    const r = await call(`/api/properties/${propertyId}/submit`, "POST");
    setBusy(false);
    if (!r.ok) return setMsg(r.error ?? "ارسال انجام نشد.");
    router.push(`/properties/${propertyId}`); router.refresh();
  }
  async function removeIt() {
    if (!window.confirm("این آگهی و تصاویرش برای همیشه حذف شود؟")) return;
    setBusy(true); setMsg(null);
    const r = await call(`/api/properties/${propertyId}`, "DELETE");
    setBusy(false);
    if (!r.ok) return setMsg(r.error ?? "حذف انجام نشد.");
    router.push("/account/properties"); router.refresh();
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        {canSubmit && <Button onClick={submitIt} disabled={busy}>ارسال برای بررسی</Button>}
        <Button variant="secondary" onClick={removeIt} disabled={busy}>حذف آگهی</Button>
      </div>
      {msg && <p role="alert" className="text-sm text-danger-600">{msg}</p>}
    </div>
  );
}
