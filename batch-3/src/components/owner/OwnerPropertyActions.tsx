"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

/** تمدید و کپی آگهی. قوانین واقعی سمت سرور است؛ این فقط رابط است. */
export function OwnerPropertyActions({ id, canRenew, renewLabel }: { id: string; canRenew: boolean; renewLabel: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function post(path: "renew" | "duplicate") {
    setBusy(true); setMsg(null);
    try {
      const res = await fetch(`/api/properties/${encodeURIComponent(id)}/${path}`, { method: "POST", credentials: "same-origin" });
      const data = (await res.json()) as { ok: boolean; id?: string; error?: string };
      if (!res.ok || !data.ok) return setMsg(data.error ?? "انجام نشد.");
      if (path === "duplicate" && data.id) router.push(`/properties/${data.id}/edit`);
      else router.refresh();
    } catch { setMsg("ارتباط با سرور برقرار نشد."); } finally { setBusy(false); }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex gap-2">
        {canRenew && <Button size="sm" onClick={() => post("renew")} disabled={busy}>{renewLabel}</Button>}
        <Button size="sm" variant="ghost" onClick={() => post("duplicate")} disabled={busy}>کپی آگهی</Button>
      </div>
      {msg && <p role="alert" className="text-xs text-danger-600">{msg}</p>}
    </div>
  );
}
