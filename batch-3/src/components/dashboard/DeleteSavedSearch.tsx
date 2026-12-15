"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function DeleteSavedSearch({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function go() {
    if (!window.confirm("این جست‌وجو و اعلان‌هایش حذف شود؟")) return;
    setBusy(true);
    await fetch(`/api/saved-searches/${id}`, { method: "DELETE", credentials: "same-origin" }).catch(() => undefined);
    setBusy(false);
    router.refresh();
  }
  return <Button variant="ghost" size="sm" onClick={go} disabled={busy}>حذف</Button>;
}
