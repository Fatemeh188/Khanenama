"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

type Raw = Record<string, string | string[] | undefined>;

export function SaveSearchButton({ basePath, params, signedIn }: { basePath: "/buy" | "/rent"; params: Raw; signedIn: boolean }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [msg, setMsg] = useState("");
  if (!signedIn) return <Link href="/login" className="text-sm font-semibold underline">برای ذخیره‌ی جست‌وجو وارد شوید</Link>;
  async function go() {
    setState("busy"); setMsg("");
    try {
      const clean: Record<string, string | string[]> = {};
      for (const [k, v] of Object.entries(params)) if (v !== undefined && k !== "page" && k !== "sort" && k !== "view") clean[k] = v;
      const res = await fetch("/api/saved-searches", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ basePath, params: clean }) });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (res.ok) { setState("done"); setMsg("ذخیره شد؛ با آگهی جدید مشابه اعلان می‌گیرید."); }
      else { setState("idle"); setMsg(data?.error ?? "ذخیره نشد."); }
    } catch { setState("idle"); setMsg("خطای شبکه."); }
  }
  return (
    <span className="flex items-center gap-3">
      <Button variant="secondary" size="sm" onClick={go} disabled={state !== "idle"}>{state === "done" ? "ذخیره شد ✓" : "ذخیره‌ی جست‌وجو و اعلان"}</Button>
      {msg && <span role="status" className="text-xs text-ink-500">{msg}</span>}
    </span>
  );
}
