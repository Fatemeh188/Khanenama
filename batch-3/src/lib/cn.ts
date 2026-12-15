/** ترکیب شرطی نام کلاس‌ها (جایگزین سبک clsx) */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
