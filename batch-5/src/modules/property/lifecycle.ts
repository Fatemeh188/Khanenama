/** چرخه‌ی عمر آگهی منتشرشده: انقضا، پنجره‌ی تمدید و زمان هشدار. خالص و قابل تست. */
export const LISTING_TTL_DAYS = 60;
export const RENEW_WINDOW_DAYS = 14;
/** هشدار انقضا وقتی «روزهای باقی‌مانده» دقیقاً برابر این مقادیر است (کران روزانه یک‌بار اجرا می‌شود) */
export const WARN_DAYS = [7, 1] as const;

const DAY_MS = 86_400_000;

export const expiresAt = (publishedAt: Date): Date => new Date(publishedAt.getTime() + LISTING_TTL_DAYS * DAY_MS);

/** روزهای باقی‌مانده (رو به بالا گرد می‌شود). ۰ یا منفی = منقضی. */
export const daysLeft = (publishedAt: Date, now: Date): number => Math.ceil((expiresAt(publishedAt).getTime() - now.getTime()) / DAY_MS);

export const isExpired = (publishedAt: Date, now: Date) => daysLeft(publishedAt, now) <= 0;

/** تمدید فقط نزدیک انقضا، تا تمدیدِ پیاپی آگهی را برای همیشه بالای فهرست نگه ندارد. */
export const canRenewPublished = (publishedAt: Date, now: Date) => {
  const left = daysLeft(publishedAt, now);
  return left > 0 && left <= RENEW_WINDOW_DAYS;
};

export const shouldWarn = (left: number) => (WARN_DAYS as readonly number[]).includes(left);
