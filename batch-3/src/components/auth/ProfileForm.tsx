"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";

export function ProfileForm({ initialName }: { initialName: string }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const res = await fetch("/api/account/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }), credentials: "same-origin" });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    setBusy(false);
    if (res.ok && data.ok) { setMsg({ ok: true, text: "ذخیره شد." }); router.refresh(); }
    else setMsg({ ok: false, text: data.error ?? "ذخیره ممکن نشد." });
  }

  return (
    <form onSubmit={save} className="flex max-w-sm flex-col gap-3" noValidate>
      <Field label="نام و نام خانوادگی" htmlFor="name" error={msg && !msg.ok ? msg.text : undefined}>
        <Input id="name" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={busy || name.trim().length < 2}>{busy ? "در حال ذخیره…" : "ذخیره"}</Button>
        {msg?.ok && <span role="status" className="text-sm text-success-600">{msg.text}</span>}
      </div>
    </form>
  );
}
