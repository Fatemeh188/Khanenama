"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function BecomeOwnerButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  async function go() {
    setBusy(true); setMsg(null);
    const res = await fetch("/api/account/become-owner", { method: "POST", credentials: "same-origin" }).catch(() => null);
    if (!res?.ok) { setMsg("فعال‌سازی انجام نشد."); setBusy(false); return; }
    router.push("/properties/new"); router.refresh();
  }
  return (
    <div className="flex flex-col gap-2">
      <Button onClick={go} disabled={busy}>{busy ? "در حال فعال‌سازی…" : "فعال‌سازی ثبت آگهی (مالک)"}</Button>
      {msg && <p role="alert" className="text-sm text-danger-600">{msg}</p>}
    </div>
  );
}
