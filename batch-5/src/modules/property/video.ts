/** فقط لینک https به چند سرویس ویدیوی شناخته‌شده؛ بدون embed (هیچ iframe یا اسکریپت خارجی بارگذاری نمی‌شود). */
export const VIDEO_HOSTS = ["aparat.com", "www.aparat.com", "youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "vimeo.com", "www.vimeo.com"] as const;

export function parseVideoUrl(raw: unknown): { ok: true; value: string | null } | { ok: false; error: string } {
  if (raw === undefined || raw === null) return { ok: true, value: null };
  if (typeof raw !== "string") return { ok: false, error: "نشانی ویدیو نامعتبر است." };
  const s = raw.trim();
  if (!s) return { ok: true, value: null };
  if (s.length > 300) return { ok: false, error: "نشانی ویدیو بیش از حد طولانی است." };
  let u: URL;
  try { u = new URL(s); } catch { return { ok: false, error: "نشانی ویدیو نامعتبر است." }; }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return { ok: false, error: "فقط نشانی https (بدون نام‌کاربری/پورت) پذیرفته می‌شود." };
  if (!(VIDEO_HOSTS as readonly string[]).includes(u.hostname.toLowerCase())) return { ok: false, error: "فقط لینک آپارات، یوتیوب یا ویمئو پذیرفته می‌شود." };
  if (u.pathname === "/" ) return { ok: false, error: "نشانی باید به یک ویدیو اشاره کند." };
  u.hash = "";
  return { ok: true, value: u.toString() };
}
