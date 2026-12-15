"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { detectInstallPlatform, type InstallPlatform } from "@/lib/pwa";

interface BeforeInstallPromptEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }
const KEY = "khanenama-install-dismissed";

/** پیشنهاد نصب برنامه. فقط در مرورگرهای پشتیبان؛ پس از رد، دیگر نشان داده نمی‌شود. */
export function InstallPrompt() {
  const [platform, setPlatform] = useState<InstallPlatform>("unsupported");
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    let dismissed = false;
    try { dismissed = localStorage.getItem(KEY) === "1"; } catch { /* حالت خصوصی */ }
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const compute = (has: boolean) => detectInstallPlatform(navigator.userAgent, { standalone, hasPrompt: has });
    setPlatform(compute(false));
    setHidden(dismissed);
    const onPrompt = (e: Event) => { e.preventDefault(); setEvent(e as BeforeInstallPromptEvent); setPlatform(compute(true)); };
    const onInstalled = () => setPlatform("installed");
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  function dismiss() {
    setHidden(true);
    try { localStorage.setItem(KEY, "1"); } catch { /* مهم نیست */ }
  }

  if (hidden || platform === "installed" || platform === "unsupported") return null;
  return (
    <aside role="region" aria-label="نصب برنامه" className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md flex-col gap-3 rounded-[var(--radius-card)] border border-sand-300 bg-cream-50 p-4 shadow-[var(--shadow-card)]">
      <p className="text-sm font-semibold leading-7">
        {platform === "prompt" && "خانه‌نما را روی دستگاهتان نصب کنید تا سریع‌تر باز شود."}
        {platform === "ios-safari" && "برای نصب: دکمه‌ی «اشتراک‌گذاری» (Share) را بزنید و «افزودن به صفحه‌ی اصلی» را انتخاب کنید."}
        {platform === "ios-other" && "نصب روی آیفون فقط از مرورگر Safari ممکن است؛ این صفحه را در Safari باز کنید."}
      </p>
      <div className="flex gap-2">
        {platform === "prompt" && event && (
          <Button size="sm" onClick={async () => { await event.prompt(); await event.userChoice.catch(() => undefined); setEvent(null); dismiss(); }}>نصب</Button>
        )}
        <Button size="sm" variant="ghost" onClick={dismiss}>بعداً</Button>
      </div>
    </aside>
  );
}
