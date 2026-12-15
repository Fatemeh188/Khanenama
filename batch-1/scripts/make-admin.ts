/**
 * ساخت/ارتقای مدیر یا ناظر بدون SQL دستی.
 * اجرا:   npm run make-admin -- 09123456789            (مدیر)
 *         npm run make-admin -- 09123456789 MODERATOR   (ناظر)
 * اگر کاربر هنوز وارد سایت نشده باشد ساخته می‌شود؛ با اولین ورود با همان شماره، نقش را دارد.
 * نیازمند .env.local با DATABASE_URL. چند بار اجرا بی‌خطر است.
 */
import { PrismaClient } from "@prisma/client";
import { parseMakeAdminArgs } from "../src/lib/make-admin-args";

async function main() {
  const a = parseMakeAdminArgs(process.argv.slice(2));
  if (!a.ok) { console.error(a.error); process.exit(1); }
  if (!process.env.DATABASE_URL) { console.error("DATABASE_URL در .env.local تنظیم نشده است."); process.exit(1); }
  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.upsert({ where: { phone: a.phone }, update: {}, create: { phone: a.phone } });
    for (const role of ["USER", a.role] as const) {
      await prisma.userRole.upsert({ where: { userId_role: { userId: user.id, role } }, update: {}, create: { userId: user.id, role } });
    }
    console.log(`✓ ${a.phone} اکنون ${a.role === "ADMIN" ? "مدیر" : "ناظر"} است.`);
  } finally { await prisma.$disconnect(); }
}
main().catch((e) => { console.error("ناموفق:", e instanceof Error ? e.message : e); process.exit(1); });
