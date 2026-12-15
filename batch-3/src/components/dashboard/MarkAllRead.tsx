"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function MarkAllRead({ disabled }: { disabled: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    await fetch("/api/notifications/read", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => undefined);
    setBusy(false);
    router.refresh();
  }
  return <Button variant="secondary" size="sm" onClick={go} disabled={busy || disabled}>علامت‌گذاری همه به‌عنوان خوانده‌شده</Button>;
}
