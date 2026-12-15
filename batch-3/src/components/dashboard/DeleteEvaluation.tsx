"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function DeleteEvaluation({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function go() {
    if (!window.confirm("این بررسی حذف شود؟")) return;
    setBusy(true);
    await fetch(`/api/evaluations/${id}`, { method: "DELETE", credentials: "same-origin" }).catch(() => undefined);
    setBusy(false);
    router.refresh();
  }
  return <Button variant="ghost" size="sm" onClick={go} disabled={busy}>حذف</Button>;
}
