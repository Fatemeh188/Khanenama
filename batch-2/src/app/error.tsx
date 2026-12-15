"use client";

import { Button } from "@/components/ui/Button";

/** خطای غیرمنتظره در هر صفحه — بدون نمایش جزئیات داخلی. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-extrabold">مشکلی پیش آمد</h1>
      <p className="text-ink-700/90">درخواست شما انجام نشد. دوباره تلاش کنید؛ اگر ادامه داشت، بعداً سر بزنید.</p>
      {error.digest && <p dir="ltr" className="text-xs text-ink-500">کد پیگیری: {error.digest}</p>}
      <Button onClick={reset}>تلاش دوباره</Button>
    </main>
  );
}
