"use client";

import { useState } from "react";
import { shareLinks } from "@/lib/seo";

/** اشتراک‌گذاری: تلگرام، واتساپ و کپی لینک. فقط لینک عمومی آگهی ارسال می‌شود. */
export function ShareLinks({ path, title }: { path: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => `${window.location.origin}${path}`;
  const open = (kind: "telegram" | "whatsapp") => window.open(shareLinks(url(), title)[kind], "_blank", "noopener,noreferrer");
  async function copy() {
    try { await navigator.clipboard.writeText(url()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* مرورگر اجازه نداد */ }
  }
  const cls = "rounded-[var(--radius-control)] border border-sand-300 bg-cream-50 px-3 py-1.5 text-xs font-semibold hover:bg-cream-200";
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="اشتراک‌گذاری">
      <button type="button" className={cls} onClick={() => open("telegram")}>تلگرام</button>
      <button type="button" className={cls} onClick={() => open("whatsapp")}>واتساپ</button>
      <button type="button" className={cls} onClick={copy}>{copied ? "کپی شد ✓" : "کپی لینک"}</button>
    </div>
  );
}
