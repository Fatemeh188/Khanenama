import type { NewNotification } from "./types";

/** فقط رویدادهای مهم پیامک می‌شوند؛ هشدار جست‌وجو و بقیه فقط داخل سایت می‌مانند. */
export const SMS_TYPES: ReadonlySet<string> = new Set(["message.new", "appointment.requested", "appointment.cancelled"]);

export interface SmsNotifierDeps {
  enabled: () => boolean;
  getPhone: (userId: string) => Promise<string | null>;
  send: (phone: string, message: string) => Promise<void>;
  siteUrl?: string;
}

/**
 * اعلان داخلی → پیامک (اختیاری). فقط با فعال بودن تنظیم (SMS_NOTIFY=true و پیامک واقعی).
 * متن پیامک فقط عنوان اعلان است، بدون محتوای پیام یا اطلاعات تماس. هر خطا بلعیده می‌شود (اعلان اصلی ثبت شده است).
 */
export function makeSmsNotifier(d: SmsNotifierDeps): (n: NewNotification) => Promise<void> {
  return async (n) => {
    try {
      if (!d.enabled() || !SMS_TYPES.has(n.type)) return;
      const phone = await d.getPhone(n.userId);
      if (!phone) return;
      const link = d.siteUrl && n.href ? ` ${d.siteUrl.replace(/\/$/, "")}${n.href}` : "";
      await d.send(phone, `خانه‌نما: ${n.title.slice(0, 60)}${link}`);
    } catch { /* best-effort */ }
  };
}
