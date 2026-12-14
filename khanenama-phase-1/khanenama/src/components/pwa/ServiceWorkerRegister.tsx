"use client";

import { useEffect } from "react";

/** ثبت Service Worker فقط در production (تا در توسعه کش مزاحم نشود). */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      /* نصب PWA اختیاری است؛ خطا نباید تجربه‌ی کاربر را مختل کند */
    });
  }, []);
  return null;
}
