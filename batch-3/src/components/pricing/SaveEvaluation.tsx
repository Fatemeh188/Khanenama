"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

export function SaveEvaluation({ fields, signedIn, loginHref }: { fields: Record<string, string>; signedIn: boolean; loginHref: string }) {
  const [state, setState] = useState<"idle" | "busy" | "saved" | "error">("idle");
  const [msg, setMsg] = useState("");
  if (!signedIn) return <Link href={loginHref} className="text-sm font-semibold underline">برای ذخیره‌ی این بررسی در داشبورد وارد شوید</Link>;
  if (state === "saved") return <p role="status" className="text-sm">ذخیره شد. <Link href="/dashboard/evaluations" className="font-bold underline">مشاهده در داشبورد</Link></p>;
  async function save() {
    setState("busy");
    try {
      const res = await fetch("/api/evaluations", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(fields) });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (res.ok && data.ok) setState("saved"); else { setState("error"); setMsg(data.error ?? "ذخیره نشد."); }
    } catch { setState("error"); setMsg("ارتباط با سرور برقرار نشد."); }
  }
  return (
    <div className="flex flex-col gap-1">
      <Button variant="secondary" size="sm" onClick={save} disabled={state === "busy"}>{state === "busy" ? "در حال ذخیره…" : "ذخیره در داشبورد"}</Button>
      {state === "error" && <p role="alert" className="text-xs text-danger-600">{msg}</p>}
    </div>
  );
}
