"use client";

/** آخرین خط دفاع: خطا در خود layout. استایل درون‌خطی، چون ممکن است CSS بارگذاری نشده باشد. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="fa" dir="rtl">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#faf6ee", color: "#3b2a1a", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, textAlign: "center", padding: "1rem" }}>
        <div>
          <h1>مشکلی پیش آمد</h1>
          <p>سایت موقتاً در دسترس نیست. چند لحظه بعد دوباره تلاش کنید.</p>
          {error.digest && <p dir="ltr" style={{ fontSize: 12, opacity: 0.6 }}>{error.digest}</p>}
          <button onClick={reset} style={{ padding: "0.6rem 1.2rem", borderRadius: 12, border: 0, background: "#6b4423", color: "#fff", cursor: "pointer" }}>تلاش دوباره</button>
        </div>
      </body>
    </html>
  );
}
