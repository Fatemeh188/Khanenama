import { PropertyService } from "./service";
import { InMemoryPropertyStore } from "./memory-store";
import { LocalStorage } from "./storage";
import type { PropertyStore, StorageProvider } from "./types";
import { isProduction } from "../auth/container";

/**
 * - DATABASE_URL موجود → آگهی‌های واقعی (Postgres)؛ وگرنه سایت با داده‌ی نمایشی کار می‌کند (isLiveData() = false).
 * - R2_* کامل → ذخیره‌ی تصاویر روی R2؛ وگرنه فقط در توسعه‌ی محلی روی دیسک. در production بدون R2 آپلود غیرفعال است.
 * - AUTO_APPROVE=true → انتشار خودکار پس از ارسال (فقط دمو؛ تا فاز ۷).
 */
const key = Symbol.for("khanenama.property");
const g = globalThis as unknown as Record<symbol, PropertyService | undefined>;

export const isLiveData = () => !!process.env.DATABASE_URL;

export function r2Config() {
  const { R2_ACCOUNT_ID: accountId, R2_ACCESS_KEY_ID: accessKeyId, R2_SECRET_ACCESS_KEY: secretAccessKey, R2_BUCKET: bucket, R2_PUBLIC_URL: publicUrl } = process.env;
  return accountId && accessKeyId && secretAccessKey && bucket && publicUrl ? { accountId, accessKeyId, secretAccessKey, bucket, publicUrl } : null;
}

/** آیا آپلود تصویر در این محیط ممکن است؟ */
export const uploadsEnabled = () => !!r2Config() || !isProduction();

async function createStorage(): Promise<StorageProvider> {
  const cfg = r2Config();
  if (cfg) {
    const { R2Storage } = await import("./r2-storage");
    return new R2Storage(cfg);
  }
  return new LocalStorage();
}

async function createStore(): Promise<PropertyStore> {
  if (process.env.DATABASE_URL) {
    const { PrismaPropertyStore } = await import("./prisma-store");
    return new PrismaPropertyStore();
  }
  return new InMemoryPropertyStore();
}

export async function getPropertyService(): Promise<PropertyService> {
  const cached = g[key];
  if (cached) return cached;
  const svc = new PropertyService({
    store: await createStore(),
    storage: await createStorage(),
    secret: process.env.SESSION_SECRET || "dev-only-secret-change-me-dev-only-secret",
    autoApprove: process.env.AUTO_APPROVE === "true",
    // import پویا: چرخه‌ی ایستای property ↔ appointment ایجاد نمی‌شود
    onContentEdited: async (p) => {
      const { getVerificationStore } = await import("../verification/container");
      await (await getVerificationStore()).clear(p.id);
    },
    onPriceChange: async (p, from, to) => {
      const { getPriceHistoryStore } = await import("../price-history/container");
      await (await getPriceHistoryStore()).record({ propertyId: p.id, at: new Date(), from, to });
    },
    onExpire: async (p) => {
      const { getNotificationService } = await import("../appointment/container");
      await (await getNotificationService()).notify({ userId: p.ownerId, type: "property.expired", title: `آگهی منقضی شد: ${p.title}`, body: "مهلت آگهی تمام شد. برای انتشار دوباره، آن را تمدید کنید.", href: "/account/properties" });
    },
    onExpiring: async (p, left) => {
      const { getNotificationService } = await import("../appointment/container");
      await (await getNotificationService()).notify({ userId: p.ownerId, type: "property.expiring", title: `${left === 1 ? "فردا" : `${left} روز دیگر`} آگهی شما منقضی می‌شود`, body: `«${p.title}» — برای ادامه‌ی نمایش، آن را تمدید کنید.`, href: "/account/properties" });
    },
    onDecision: async (p, decision, note, actor) => {
      const { getAuditService } = await import("../audit/container");
      await (await getAuditService()).recordSafe({ actor, action: `property.${decision}`, targetType: "property", targetId: p.id, meta: { note, owner: p.ownerId } });
      const { getNotificationService } = await import("../appointment/container");
      const text = { approve: ["آگهی شما منتشر شد", "آگهی شما تأیید و منتشر شد."], reject: ["آگهی شما رد شد", "آگهی شما رد شد."], "needs-info": ["نیاز به اصلاح آگهی", "ناظر برای انتشار آگهی اصلاحاتی خواسته است."], "take-down": ["آگهی شما جمع شد", "آگهی منتشرشده‌ی شما پس از بررسی جمع شد."] }[decision] as [string, string];
      await (await getNotificationService()).notify({ userId: p.ownerId, type: `property.${decision}`, title: `${text[0]}: ${p.title}`, body: note ? `${text[1]} توضیح ناظر: ${note}` : text[1], href: `/properties/${p.id}/edit` });
    },
  });
  g[key] = svc;
  return svc;
}
