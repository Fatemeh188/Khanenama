"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";

/** دکمه‌ی «بازگشت به بالا» (گوشه‌ی پایین، مطابق مرجع) */
export function ScrollTopButton() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (!visible) return null;
  return (
    <button
      type="button"
      aria-label="بازگشت به بالای صفحه"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className="fixed bottom-5 end-5 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full bg-brown-700 text-cream-50 shadow-[var(--shadow-card)] hover:bg-brown-800"
    >
      <Icon name="arrowUp" size={22} />
    </button>
  );
}
