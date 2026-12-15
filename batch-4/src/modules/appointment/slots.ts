/** زمان‌بندی بازدید بر پایه‌ی وقت تهران. ایران از ۱۴۰۱ ساعت تابستانی ندارد؛ اختلاف ثابت UTC+03:30 است. */
export const TEHRAN_OFFSET_MIN = 210;
export const OPEN_HOUR = 9;      // اولین شروع: ۰۹:۰۰
export const LAST_START_HOUR = 18; // آخرین شروع: ۱۸:۳۰
export const SLOT_MINUTES = 30;
export const MIN_LEAD_MS = 2 * 3600_000;
export const MAX_DAYS_AHEAD = 30;

export interface TehranParts { year: number; month: number; day: number; hour: number; minute: number }

/** اجزای تقویم میلادی به وقت تهران */
export function tehranParts(d: Date): TehranParts {
  const t = new Date(d.getTime() + TEHRAN_OFFSET_MIN * 60_000);
  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate(), hour: t.getUTCHours(), minute: t.getUTCMinutes() };
}

/** لحظه‌ی UTC متناظر با زمان محلی تهران */
export function fromTehran(year: number, month: number, day: number, hour = 0, minute = 0): Date {
  return new Date(Date.UTC(year, month - 1, day, hour, minute) - TEHRAN_OFFSET_MIN * 60_000);
}

export type SlotCheck = { ok: true; date: Date } | { ok: false; error: string };

export function checkSlot(input: unknown, now: Date): SlotCheck {
  if (typeof input !== "string" || input.length > 40) return { ok: false, error: "زمان بازدید نامعتبر است." };
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return { ok: false, error: "زمان بازدید نامعتبر است." };
  const p = tehranParts(date);
  const onGrid = date.getUTCSeconds() === 0 && date.getUTCMilliseconds() === 0 && p.minute % SLOT_MINUTES === 0;
  const inHours = p.hour >= OPEN_HOUR && (p.hour < LAST_START_HOUR || (p.hour === LAST_START_HOUR && p.minute <= 30));
  if (!onGrid || !inHours) return { ok: false, error: "بازدید فقط بین ۹:۰۰ تا ۱۹:۰۰ و در ساعت‌های رُند یا نیم‌ساعت ممکن است." };
  if (date.getTime() < now.getTime() + MIN_LEAD_MS) return { ok: false, error: "زمان بازدید باید حداقل ۲ ساعت بعد باشد." };
  if (date.getTime() > now.getTime() + MAX_DAYS_AHEAD * 86_400_000) return { ok: false, error: `زمان بازدید حداکثر ${MAX_DAYS_AHEAD} روز آینده می‌تواند باشد.` };
  return { ok: true, date };
}

/** زمان‌های قابل رزرو برای ۱۴ روز آینده، گروه‌بندی‌شده بر اساس روز تهران */
export function generateSlots(now: Date, days = 14): Array<{ day: Date; slots: Date[] }> {
  const today = tehranParts(now);
  const out: Array<{ day: Date; slots: Date[] }> = [];
  for (let i = 0; i <= days; i++) {
    const base = fromTehran(today.year, today.month, today.day + i);
    const bp = tehranParts(base);
    const slots: Date[] = [];
    for (let h = OPEN_HOUR; h <= LAST_START_HOUR; h++) for (const m of [0, 30]) {
      const d = fromTehran(bp.year, bp.month, bp.day, h, m);
      if (checkSlot(d.toISOString(), now).ok) slots.push(d);
    }
    if (slots.length) out.push({ day: base, slots });
  }
  return out;
}
