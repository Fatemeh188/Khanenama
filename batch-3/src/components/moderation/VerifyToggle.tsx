"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function VerifyToggle({ propertyId, verified }: { propertyId: string; verified: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function go() {
    setBusy(true); setErr("");
    try {
      const res = await fetch(`/api/moderation/properties/${propertyId}/verify`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ verified: !verified }) });
      if (res.ok) router.refresh(); else setErr(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "انجام نشد.");
    } catch { setErr("خطای شبکه."); }
    setBusy(false);
  }
  return (
    <div className="flex flex-col gap-2">
      <Button variant={verified ? "ghost" : "secondary"} onClick={go} disabled={busy}>{verified ? "برداشتن نشان بررسی" : "ثبت نشان «بررسی‌شده»"}</Button>
      {err && <p role="alert" className="text-xs text-red-700">{err}</p>}
    </div>
  );
}
