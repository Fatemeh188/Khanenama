/**
 * فقط مسیرهای داخلی سایت را می‌پذیرد (جلوگیری از Open Redirect).
 * «/dashboard» مجاز؛ «//evil.com»، «https://evil.com»، «/\evil.com» و مقادیر خالی → fallback.
 */
export function safeRedirectPath(next: string | null | undefined, fallback = "/account"): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  if (/[\u0000-\u001f]/.test(next)) return fallback;
  try {
    const u = new URL(next, "http://internal.invalid");
    if (u.origin !== "http://internal.invalid") return fallback;
    if (u.pathname === "/login") return fallback;
  } catch {
    return fallback;
  }
  return next;
}
