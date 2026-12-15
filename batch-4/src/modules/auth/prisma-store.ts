import { PrismaClient, type Prisma } from "@prisma/client";
import type { AuthStore, OtpRecord, Role, SessionRecord, User } from "./types";

/** یک نمونه PrismaClient برای هر پروسس (جلوگیری از اتصال‌های زیاد در HMR و Serverless) */
const g = globalThis as unknown as { __khPrisma?: PrismaClient };
export const prisma: PrismaClient = g.__khPrisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") g.__khPrisma = prisma;

type DbUser = Prisma.UserGetPayload<{ include: { roles: true } }>;
const toUser = (u: DbUser): User => ({
  id: u.id,
  phone: u.phone,
  name: u.name,
  status: u.status,
  roles: u.roles.map((r) => r.role as Role),
  createdAt: u.createdAt,
});

/** پیاده‌سازی Postgres (Neon). ⚠️ در این محیط ساخت، Prisma نصب/اجرا نشده؛ پس از `npm install` و migrate تأیید شود. */
export class PrismaAuthStore implements AuthStore {
  countOtpSince(phone: string, since: Date) {
    return prisma.otpRecord.count({ where: { phone, createdAt: { gte: since } } });
  }

  async lastOtpCreatedAt(phone: string) {
    const r = await prisma.otpRecord.findFirst({ where: { phone }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
    return r?.createdAt ?? null;
  }

  createOtp(input: { phone: string; codeHash: string; expiresAt: Date; createdAt: Date }): Promise<OtpRecord> {
    return prisma.otpRecord.create({ data: input });
  }

  getLatestActiveOtp(phone: string, now: Date): Promise<OtpRecord | null> {
    return prisma.otpRecord.findFirst({
      where: { phone, consumedAt: null, expiresAt: { gt: now } },
      orderBy: { createdAt: "desc" },
    });
  }

  async incrementOtpAttempts(id: string) {
    // افزایش اتمیک در سطح SQL
    const r = await prisma.otpRecord.update({ where: { id }, data: { attempts: { increment: 1 } }, select: { attempts: true } });
    return r.attempts;
  }

  async consumeOtp(id: string, now: Date) {
    // شرط consumedAt=null در همان UPDATE؛ فقط یک درخواست موفق می‌شود
    const r = await prisma.otpRecord.updateMany({ where: { id, consumedAt: null }, data: { consumedAt: now } });
    return r.count === 1;
  }

  async upsertUserByPhone(phone: string, now: Date) {
    const u = await prisma.user.upsert({
      where: { phone },
      update: {},
      create: { phone, createdAt: now, roles: { create: [{ role: "USER" }] } },
      include: { roles: true },
    });
    return toUser(u);
  }

  async getUser(id: string) {
    const u = await prisma.user.findUnique({ where: { id }, include: { roles: true } });
    return u ? toUser(u) : null;
  }

  async updateUserName(id: string, name: string) {
    try {
      const u = await prisma.user.update({ where: { id }, data: { name }, include: { roles: true } });
      return toUser(u);
    } catch {
      return null;
    }
  }

  async addRole(userId: string, role: Role) {
    try {
      await prisma.userRole.upsert({ where: { userId_role: { userId, role } }, update: {}, create: { userId, role } });
    } catch {
      return null;
    }
    return this.getUser(userId);
  }

  async removeRole(userId: string, role: Role) {
    if (role !== "USER") await prisma.userRole.deleteMany({ where: { userId, role } });
    return this.getUser(userId);
  }

  async setUserStatus(userId: string, status: User["status"]) {
    try {
      const u = await prisma.user.update({ where: { id: userId }, data: { status }, include: { roles: true } });
      return toUser(u);
    } catch {
      return null;
    }
  }

  async listUsers(q: { search?: string; role?: Role; status?: User["status"] }, limit: number, offset: number) {
    const digits = (q.search ?? "").replace(/\D/g, "").replace(/^0+/, "");
    const text = (q.search ?? "").trim();
    const where: Prisma.UserWhereInput = {
      ...(q.role ? { roles: { some: { role: q.role } } } : {}),
      ...(q.status ? { status: q.status } : {}),
      ...(text ? { OR: [...(digits.length >= 4 ? [{ phone: { contains: digits } }] : []), { name: { contains: text, mode: "insensitive" as const } }] } : {}),
    };
    const [rows, total] = await Promise.all([
      prisma.user.findMany({ where, include: { roles: true }, orderBy: { createdAt: "desc" }, take: limit, skip: offset }),
      prisma.user.count({ where }),
    ]);
    return { users: rows.map(toUser), total };
  }

  async countUsersByRole() {
    const out: Record<Role, number> = { USER: 0, OWNER: 0, AGENT: 0, MODERATOR: 0, ADMIN: 0 };
    for (const g of await prisma.userRole.groupBy({ by: ["role"], _count: { _all: true } })) out[g.role as Role] = g._count._all;
    return out;
  }

  createSession(input: { tokenHash: string; userId: string; expiresAt: Date; createdAt: Date }): Promise<SessionRecord> {
    return prisma.session.create({ data: input });
  }

  async findSession(tokenHash: string) {
    const s = await prisma.session.findUnique({ where: { tokenHash }, include: { user: { include: { roles: true } } } });
    if (!s) return null;
    const { user, ...session } = s;
    return { session, user: toUser(user) };
  }

  async deleteSession(tokenHash: string) {
    await prisma.session.deleteMany({ where: { tokenHash } });
  }

  async deleteSessionsOfUser(userId: string) {
    await prisma.session.deleteMany({ where: { userId } });
  }

  async purgeExpired(now: Date) {
    await prisma.session.deleteMany({ where: { expiresAt: { lte: now } } });
    await prisma.otpRecord.deleteMany({ where: { expiresAt: { lte: new Date(now.getTime() - 24 * 3600_000) } } });
  }
}
