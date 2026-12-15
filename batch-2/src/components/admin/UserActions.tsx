"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

const ROLE_FA: Record<string, string> = { OWNER: "مالک", AGENT: "مشاور", MODERATOR: "ناظر" };
const MANAGEABLE = ["OWNER", "AGENT", "MODERATOR"] as const;

/** اقدام‌های مدیر روی یک کاربر. همه‌ی بررسی‌های واقعی سمت سرور است؛ این فقط رابط است. */
export function UserActions({ userId, status, roles }: { userId: string; status: "ACTIVE" | "SUSPENDED"; roles: string[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  async function call(path: string, body: Record<string, unknown>) {
    setBusy(true); setMsg(null);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/${path}`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) return setMsg(data.error ?? "انجام نشد.");
      setReason("");
      router.refresh();
    } catch { setMsg("ارتباط با سرور برقرار نشد."); } finally { setBusy(false); }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {MANAGEABLE.map((r) => {
          const has = roles.includes(r);
          return <Button key={r} size="sm" variant={has ? "primary" : "ghost"} disabled={busy} aria-pressed={has}
            onClick={() => call("roles", { op: has ? "revoke" : "grant", role: r })}>{has ? `سلب ${ROLE_FA[r]}` : `اعطای ${ROLE_FA[r]}`}</Button>;
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {status === "ACTIVE" ? (
          <>
            <label className="sr-only" htmlFor={`reason-${userId}`}>دلیل تعلیق</label>
            <input id={`reason-${userId}`} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} placeholder="دلیل تعلیق (الزامی)" className="min-w-48 flex-1 rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 px-3 py-2 text-sm" />
            <Button size="sm" variant="secondary" disabled={busy || reason.trim().length < 3} onClick={() => call("status", { status: "SUSPENDED", reason })}>تعلیق</Button>
          </>
        ) : <Button size="sm" variant="secondary" disabled={busy} onClick={() => call("status", { status: "ACTIVE" })}>فعال‌سازی مجدد</Button>}
      </div>
      {msg && <p role="alert" className="text-xs text-danger-600">{msg}</p>}
    </div>
  );
}
