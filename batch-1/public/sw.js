/* Service Worker خانه‌نما — فاز ۱
 * قانون امنیتی: هیچ داده‌ی خصوصی کش نمی‌شود.
 *  - فقط درخواست‌های GET هم‌مبدأ
 *  - هرگز /api/*، صفحات داشبورد/مدیریت/ورود، یا پاسخ‌هایی با Set-Cookie/Authorization
 *  - فایل‌های ثابت build (/_next/static) و آیکون‌ها: cache-first
 *  - ناوبری صفحات: network-first، و در صورت قطع اینترنت فقط صفحه‌ی /offline
 */
const VERSION = "v2";
const STATIC_CACHE = `khanenama-static-${VERSION}`;
const OFFLINE_URL = "/offline";
// مسیرهای خصوصی (قطعه‌محور: «/agent» پنل مشاور است اما «/agents» فهرست عمومی است)
const PRIVATE_PREFIXES = ["/api", "/dashboard", "/admin", "/moderation", "/agent", "/login", "/account"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" }))).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("khanenama-") && k !== STATIC_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function isPrivate(url) {
  return PRIVATE_PREFIXES.some((p) => url.pathname === p || url.pathname.startsWith(p + "/"));
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (isPrivate(url)) return; // مستقیم به شبکه؛ بدون کش

  // فایل‌های ثابت و ایمن
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok && !res.headers.has("set-cookie")) cache.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  // ناوبری: شبکه، و در صورت شکست صفحه‌ی آفلاین
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(async () => (await caches.match(OFFLINE_URL)) || Response.error()),
    );
  }
});
