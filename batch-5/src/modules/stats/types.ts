/** شمارنده‌ی روزانه‌ی بازدید هر آگهی. فقط عدد؛ هیچ هویت یا IP ذخیره نمی‌شود. */
export interface StatsStore {
  /** day = "YYYY-MM-DD" (به وقت تهران) */
  increment(propertyId: string, day: string): Promise<void>;
  /** بازدید روزانه‌ی بازه‌ی [fromDay, toDay]؛ روزهای بدون بازدید در خروجی نیست */
  series(propertyId: string, fromDay: string, toDay: string): Promise<Array<{ day: string; views: number }>>;
  /** جمع بازدید از fromDay تا امروز برای چند آگهی */
  sumSince(propertyIds: string[], fromDay: string): Promise<Record<string, number>>;
  totals(propertyIds: string[]): Promise<Record<string, number>>;
}

export interface OwnerStats {
  views7: number;
  views30: number;
  total: number;
  /** ۱۴ روز اخیر، قدیمی‌ترین اول (همه‌ی روزها، صفر برای روز بدون بازدید) */
  last14: Array<{ day: string; views: number }>;
}
