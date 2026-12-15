/**
 * بررسی پیکربندی production. خالص (env را ورودی می‌گیرد) تا قابل تست باشد.
 * error = استقرار نباید انجام شود؛ warn = کار می‌کند ولی امنیت/کیفیت کمتر است.
 */
export interface EnvIssue { level: "error" | "warn"; key: string; message: string }

const has = (v: string | undefined) => !!v && v.trim().length > 0;

export function checkProductionEnv(env: Record<string, string | undefined>): EnvIssue[] {
  const out: EnvIssue[] = [];
  const err = (key: string, message: string) => out.push({ level: "error", key, message });
  const warn = (key: string, message: string) => out.push({ level: "warn", key, message });

  if (!has(env.SESSION_SECRET) || (env.SESSION_SECRET as string).length < 32) err("SESSION_SECRET", "باید حداقل ۳۲ نویسه باشد.");
  if (!has(env.DATABASE_URL)) err("DATABASE_URL", "بدون آن داده‌ها پایدار نیست (حالت نمایشی).");
  else if (!/^postgres(ql)?:\/\//.test(env.DATABASE_URL as string)) err("DATABASE_URL", "باید با postgresql:// شروع شود.");
  if (has(env.DATABASE_URL) && !has(env.DIRECT_URL)) warn("DIRECT_URL", "برای migrate لازم است.");

  if (env.AUTO_APPROVE === "true") err("AUTO_APPROVE", "در production باید false باشد (آگهی بدون بررسی ناظر منتشر می‌شود).");
  const realSms = has(env.KAVENEGAR_API_KEY);
  if (!realSms && env.DEMO_SHOW_OTP !== "true") err("KAVENEGAR_API_KEY", "نه پیامک واقعی تنظیم شده نه حالت دمو؛ ورود در production غیرفعال است.");
  if (!realSms && env.DEMO_SHOW_OTP === "true") warn("DEMO_SHOW_OTP", "کد ورود در پاسخ API نمایش داده می‌شود؛ هر کسی می‌تواند وارد شود. فقط برای دموی عمومی.");
  if (realSms && env.DEMO_SHOW_OTP === "true") warn("DEMO_SHOW_OTP", "با پیامک واقعی نادیده گرفته می‌شود؛ حذفش کنید.");

  const r2 = ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_URL"];
  const r2Set = r2.filter((k) => has(env[k]));
  if (r2Set.length > 0 && r2Set.length < r2.length) err("R2_*", `تنظیمات R2 ناقص است: ${r2.filter((k) => !has(env[k])).join("، ")}`);
  if (r2Set.length === 0) warn("R2_*", "ذخیره‌ساز تصویر تنظیم نشده؛ آپلود تصویر کار نمی‌کند.");
  if (has(env.R2_PUBLIC_URL) && !/^https:\/\/[^/]+$/.test(env.R2_PUBLIC_URL as string)) err("R2_PUBLIC_URL", "باید https و بدون / پایانی باشد.");

  if (!has(env.CRON_SECRET) || (env.CRON_SECRET as string).length < 16) warn("CRON_SECRET", "بدون آن (یا کمتر از ۱۶ نویسه) یادآور بازدید غیرفعال است.");
  if (!has(env.UPSTASH_REDIS_REST_URL) || !has(env.UPSTASH_REDIS_REST_TOKEN)) warn("UPSTASH_*", "محدودیت نرخ فقط درون‌حافظه است (روی Serverless ضعیف).");

  if (has(env.NEXT_PUBLIC_MAP_STYLE_URL) && !/^https:\/\//.test((env.NEXT_PUBLIC_MAP_STYLE_URL as string).trim())) err("NEXT_PUBLIC_MAP_STYLE_URL", "باید آدرس https باشد؛ وگرنه نقشه به OpenStreetMap برمی‌گردد.");
  return out;
}
