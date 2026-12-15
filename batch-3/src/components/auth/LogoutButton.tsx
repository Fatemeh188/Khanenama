"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }).catch(() => undefined);
    router.replace("/");
    router.refresh();
  }
  return <Button variant="secondary" onClick={logout} disabled={busy}>{busy ? "در حال خروج…" : "خروج از حساب"}</Button>;
}
