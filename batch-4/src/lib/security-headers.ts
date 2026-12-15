/**
 * هدرهای امنیتی و CSP. ماژول خالص (قابل تست) که next.config آن را استفاده می‌کند.
 * CSP بدون nonce است (سازگار با ISR/کش)؛ 'unsafe-inline' فقط برای style و اسکریپت‌های درون‌خطی‌ی Next لازم است.
 * در dev برای HMR 'unsafe-eval' اضافه می‌شود؛ در production نه.
 */
export interface CspOptions { dev?: boolean; imageHosts?: string[]; mapOrigin?: string | null }

export function buildCsp({ dev = false, imageHosts = [], mapOrigin = null }: CspOptions = {}): string {
  const img = ["'self'", "data:", "blob:", "https://*.tile.openstreetmap.org", ...imageHosts, ...(mapOrigin ? [mapOrigin] : [])];
  const d: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": img,
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", "https://*.tile.openstreetmap.org", ...(mapOrigin ? [mapOrigin] : []), ...(dev ? ["ws:", "http:"] : [])],
    "worker-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  const parts = Object.entries(d).map(([k, v]) => `${k} ${v.join(" ")}`);
  if (!dev) parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

export function securityHeaders(opts: CspOptions = {}): Array<{ key: string; value: string }> {
  return [
    { key: "Content-Security-Policy", value: buildCsp(opts) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  ];
}
