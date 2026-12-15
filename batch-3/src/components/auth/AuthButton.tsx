"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";

type Me = { name: string | null } | null | undefined; // undefined = در حال بارگذاری

/** دکمه‌ی ورود یا «حساب من» در هدر. وضعیت از /api/auth/me خوانده می‌شود (بدون کش). */
export function AuthButton({ className, loginClassName }: { className?: string; loginClassName?: string }) {
  const pathname = usePathname();
  const [me, setMe] = useState<Me>(undefined);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me", { cache: "no-store", credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d: { user: { name: string | null } | null }) => alive && setMe(d.user))
      .catch(() => alive && setMe(null));
    return () => { alive = false; };
  }, [pathname]); // پس از هر ناوبری (مثلاً بعد از ورود/خروج) دوباره

  if (me === undefined) return <span aria-hidden="true" className={cn("skeleton h-10 w-28", className)} />;
  if (me) {
    return (
      <Link href="/dashboard" className={cn(className)}>
        <Icon name="user" size={18} />
        {me.name ? me.name.split(" ")[0] : "حساب من"}
      </Link>
    );
  }
  return (
    <Link href={`/login?next=${encodeURIComponent(pathname || "/")}`} className={cn(className, loginClassName)}>
      <Icon name="user" size={18} />
      ورود / ثبت‌نام
    </Link>
  );
}
