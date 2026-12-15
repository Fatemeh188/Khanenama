"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";

const cls = "inline-flex h-9 w-9 items-center justify-center rounded-full bg-cream-50/90 text-ink-700 hover:bg-cream-50";

/**
 * قلب علاقه‌مندی. برای آگهی نمایشی یا کاربر واردنشده به صفحه‌ی ورود می‌رود.
 * به‌روزرسانی خوشبینانه؛ با خطا برمی‌گردد.
 */
export function FavoriteButton({ propertyId, title, initial, signedIn, live, className }: { propertyId: string; title: string; initial: boolean; signedIn: boolean; live: boolean; className?: string }) {
  const router = useRouter();
  const [fav, setFav] = useState(initial);
  const [busy, setBusy] = useState(false);

  if (!live || !signedIn) {
    return (
      <Link href={`/login?next=${encodeURIComponent(`/properties/${propertyId}`)}`} aria-label={`افزودن «${title}» به علاقه‌مندی‌ها (نیازمند ورود)`} className={cn(cls, className)}>
        <Icon name="heart" size={18} />
      </Link>
    );
  }

  async function toggle() {
    if (busy) return;
    setBusy(true);
    const prev = fav;
    setFav(!prev);
    try {
      const res = await fetch("/api/favorites", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ propertyId }) });
      const data = (await res.json()) as { ok: boolean; favorite?: boolean };
      if (!res.ok || !data.ok) throw new Error();
      setFav(!!data.favorite);
      router.refresh();
    } catch {
      setFav(prev);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={toggle} disabled={busy} aria-pressed={fav} aria-label={fav ? `حذف «${title}» از علاقه‌مندی‌ها` : `افزودن «${title}» به علاقه‌مندی‌ها`} className={cn(cls, fav && "text-danger-600", className)}>
      <Icon name="heart" size={18} className={fav ? "fill-current" : ""} />
    </button>
  );
}
