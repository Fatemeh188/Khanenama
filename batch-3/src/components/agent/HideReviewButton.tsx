"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function HideReviewButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function go() {
    if (!window.confirm("این نظر پنهان شود؟")) return;
    setBusy(true);
    await fetch(`/api/agent-reviews/${id}`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hidden: true }) }).catch(() => undefined);
    setBusy(false);
    router.refresh();
  }
  return <Button variant="ghost" size="sm" onClick={go} disabled={busy}>پنهان‌کردن (ناظر)</Button>;
}
