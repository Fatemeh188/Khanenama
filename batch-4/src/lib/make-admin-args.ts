import { normalizeIranMobile } from "./format/phone";

export type StaffRole = "ADMIN" | "MODERATOR";
export type MakeAdminArgs = { ok: true; phone: string; role: StaffRole } | { ok: false; error: string };

/** ورودی خط فرمان: [شماره‌ی موبایل] [ADMIN|MODERATOR] — پیش‌فرض ADMIN. خالص و قابل تست. */
export function parseMakeAdminArgs(argv: string[]): MakeAdminArgs {
  const [rawPhone, rawRole = "ADMIN", ...rest] = argv;
  if (!rawPhone || rest.length > 0) return { ok: false, error: "استفاده: npm run make-admin -- 09123456789 [ADMIN|MODERATOR]" };
  const phone = normalizeIranMobile(rawPhone);
  if (!phone) return { ok: false, error: "شماره‌ی موبایل معتبر نیست." };
  const role = rawRole.toUpperCase();
  if (role !== "ADMIN" && role !== "MODERATOR") return { ok: false, error: "نقش فقط ADMIN یا MODERATOR." };
  return { ok: true, phone, role };
}
