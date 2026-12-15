import { findDuplicates } from "./duplicates";
import { primaryValue } from "../price-history";
import { randomUUID } from "node:crypto";
import { can, requirePermission, ForbiddenError, type Permission } from "../rbac/permissions";
import type { User } from "../auth/types";
import { approximateLocation } from "./location";
import { checkImage, MAX_IMAGES_PER_PROPERTY, processImage } from "./images";
import { validatePropertyInput } from "./validation";
import { canRenewPublished, daysLeft, shouldWarn } from "./lifecycle";
import { PropertyError, type Property, type PropertyImage, type PropertyInput, type PropertyStatus, type PropertyStore, type StorageProvider } from "./types";

export interface PropertyServiceDeps {
  store: PropertyStore;
  storage: StorageProvider;
  /** راز سرور برای جابه‌جایی مختصات تقریبی */
  secret: string;
  now?: () => Date;
  /** انتشار خودکار پس از ارسال (فقط دمو؛ تا فاز ۷ که پنل ناظر ساخته می‌شود) */
  autoApprove?: boolean;
  maxActivePerUser?: number;
  /** پس از تصمیم ناظر/جمع‌کردن آگهی (برای اعلان به مالک). شکست آن عملیات را خراب نمی‌کند. */
  onDecision?: (p: Property, decision: "approve" | "reject" | "needs-info" | "take-down", note: string | null, actor: User) => Promise<void>;
  /** پس از منقضی‌شدن / هشدار نزدیک انقضا (اعلان به مالک). شکست آن عملیات را خراب نمی‌کند. */
  onExpire?: (p: Property) => Promise<void>;
  /** پس از تغییر مبلغ اصلیِ آگهی‌ی منتشرشده (فروش: قیمت، اجاره: اجاره، رهن: رهن). شکست آن ویرایش را خراب نمی‌کند. */
  /** پس از هر ویرایش محتوای مالک (برای برداشتن نشان بررسی). */
  onContentEdited?: (p: Property) => Promise<void>;
  onPriceChange?: (p: Property, from: number, to: number) => Promise<void>;
  onExpiring?: (p: Property, daysLeft: number) => Promise<void>;
  /** قابل تعویض در تست (پیش‌فرض: sharp) */
  processImage?: (input: Buffer) => Promise<{ data: Buffer; mime: string }>;
}

type Viewer = User | null | undefined;

/** وضعیت‌هایی که مالک اجازه‌ی ارسال برای بررسی دارد */
const SUBMITTABLE: PropertyStatus[] = ["DRAFT", "NEEDS_INFO", "REJECTED"];

export class PropertyService {
  private readonly now: () => Date;
  private readonly maxActive: number;
  private readonly process: NonNullable<PropertyServiceDeps["processImage"]>;

  constructor(private readonly deps: PropertyServiceDeps) {
    this.now = deps.now ?? (() => new Date());
    this.maxActive = deps.maxActivePerUser ?? 20;
    this.process = deps.processImage ?? processImage;
  }

  // ───── ساخت و ویرایش ─────

  async create(user: Viewer, raw: Record<string, unknown>): Promise<Property> {
    const u = this.needUser(user);
    requirePermission(u, "property:create");
    if ((await this.deps.store.countActiveByOwner(u.id)) >= this.maxActive) {
      throw new PropertyError("LIMIT", `حداکثر ${this.maxActive} آگهی فعال مجاز است.`);
    }
    const input = this.validate(raw);
    // شناسه‌ی نهایی پس از ایجاد معلوم می‌شود؛ مختصات تقریبی بلافاصله پس از ساخت محاسبه می‌شود
    const created = await this.deps.store.create({ ...input, ownerId: u.id, approxLat: input.lat, approxLng: input.lng, status: "DRAFT", moderationNote: null }, this.now());
    return this.refreshApprox(created, input);
  }

  async update(user: Viewer, id: string, raw: Record<string, unknown>): Promise<Property> {
    const u = this.needUser(user);
    const p = await this.mustEdit(u, id);
    const input = this.validate(raw);
    const approx = approximateLocation(this.deps.secret, p.id, input.lat, input.lng);
    // آگهی منتشرشده پس از ویرایش دوباره بررسی می‌شود (جلوگیری از تغییر محتوا پس از تأیید)
    let status = p.status;
    let publishedAt = p.publishedAt;
    if (p.status === "PUBLISHED" && !this.deps.autoApprove) { status = "SUBMITTED"; publishedAt = null; }
    const updated = await this.deps.store.update(p.id, { ...input, approxLat: approx.lat, approxLng: approx.lng, status, publishedAt }, this.now());
    if (this.deps.onContentEdited) await this.deps.onContentEdited(updated as Property).catch(() => undefined);
    // تاریخچه‌ی قیمت: فقط برای آگهی‌ای که واقعاً منتشر شده بوده و مبلغ اصلی‌اش عوض شده
    if (p.publishedAt && p.status === "PUBLISHED" && this.deps.onPriceChange) {
      const from = primaryValue(p), to = primaryValue(updated as Property);
      if (from !== null && to !== null && from !== to) await this.deps.onPriceChange(updated as Property, from, to).catch(() => undefined);
    }
    return updated as Property;
  }

  async submit(user: Viewer, id: string): Promise<Property> {
    const u = this.needUser(user);
    const p = await this.mustEdit(u, id);
    if (p.ownerId !== u.id) throw new PropertyError("FORBIDDEN", "فقط مالک آگهی می‌تواند آن را ارسال کند.");
    if (!SUBMITTABLE.includes(p.status)) throw new PropertyError("CONFLICT", "این آگهی در وضعیتی نیست که بتوان آن را ارسال کرد.");
    if (p.images.length === 0) throw new PropertyError("VALIDATION", "حداقل یک تصویر برای آگهی لازم است.", { images: "حداقل یک تصویر اضافه کنید." });
    const publish = !!this.deps.autoApprove;
    const now = this.now();
    return (await this.deps.store.update(p.id, { status: publish ? "PUBLISHED" : "SUBMITTED", publishedAt: publish ? now : null, moderationNote: null }, now)) as Property;
  }

  /**
   * تمدید آگهی توسط مالک. منتشرشده: فقط در ۱۴ روز آخر (زمان انتشار از نو). منقضی: دوباره برای بررسی ناظر ارسال می‌شود
   * (تمدید راهی برای دور زدن بررسی نیست؛ فقط با AUTO_APPROVE دموی صریح مستقیم منتشر می‌شود).
   */
  async renew(user: Viewer, id: string): Promise<Property> {
    const u = this.needUser(user);
    const p = await this.mustEdit(u, id);
    const now = this.now();
    if (p.status === "PUBLISHED") {
      if (!p.publishedAt || !canRenewPublished(p.publishedAt, now)) throw new PropertyError("CONFLICT", "تمدید فقط در ۱۴ روز آخر مهلت آگهی ممکن است.");
      return (await this.deps.store.update(p.id, { publishedAt: now }, now)) as Property;
    }
    if (p.status === "EXPIRED") {
      if (p.images.length === 0) throw new PropertyError("VALIDATION", "حداقل یک تصویر برای آگهی لازم است.", { images: "حداقل یک تصویر اضافه کنید." });
      const publish = !!this.deps.autoApprove;
      return (await this.deps.store.update(p.id, { status: publish ? "PUBLISHED" : "SUBMITTED", publishedAt: publish ? now : null, moderationNote: null }, now)) as Property;
    }
    throw new PropertyError("CONFLICT", "این آگهی در وضعیتی نیست که بتوان آن را تمدید کرد.");
  }

  /** کپی آگهی (بدون تصاویر، همیشه پیش‌نویس) برای ثبت سریع ملک مشابه؛ مشمول سقف آگهی فعال. */
  async duplicate(user: Viewer, id: string): Promise<Property> {
    const u = this.needUser(user);
    requirePermission(u, "property:create");
    const p = await this.mustEdit(u, id);
    if ((await this.deps.store.countActiveByOwner(u.id)) >= this.maxActive) throw new PropertyError("LIMIT", `حداکثر ${this.maxActive} آگهی فعال مجاز است.`);
    const { title, description, kind, transaction, city, neighborhood, district, address, videoUrl, lat, lng, area, bedrooms, floor, totalFloors, age, price, deposit, monthlyRent, amenities, approxLat, approxLng } = p;
    const created = await this.deps.store.create({
      title: `${title} (کپی)`.slice(0, 100), description, kind, transaction, city, neighborhood, district, address, videoUrl, lat, lng, area, bedrooms, floor, totalFloors, age,
      price, deposit, monthlyRent, amenities: [...amenities], ownerId: u.id, approxLat, approxLng, status: "DRAFT", moderationNote: null,
    }, this.now());
    return this.refreshApprox(created, created);
  }

  /** کار روزانه (کران): منقضی‌کردن آگهی‌های مهلت‌گذشته و هشدار روز ۷ و ۱. بدون کاربر؛ فقط از مسیر کران با راز فراخوانی می‌شود. */
  async expireStale(): Promise<{ expired: number; warned: number }> {
    const now = this.now();
    let expired = 0, warned = 0;
    for (const p of await this.deps.store.listByStatus("PUBLISHED", 5000)) {
      if (!p.publishedAt) continue;
      const left = daysLeft(p.publishedAt, now);
      if (left <= 0) {
        const u = await this.deps.store.update(p.id, { status: "EXPIRED" }, now);
        if (u) { expired++; try { await this.deps.onExpire?.(u); } catch { /* best-effort */ } }
      } else if (shouldWarn(left)) {
        warned++;
        try { await this.deps.onExpiring?.(p, left); } catch { /* best-effort */ }
      }
    }
    return { expired, warned };
  }

  /** فقط برای کران اعلان جست‌وجوی ذخیره‌شده: آگهی‌های منتشرشده (نمای عمومی) به‌همراه مالک برای کنار گذاشتن آگهی‌های خود کاربر. */
  async publishedForAlerts(limit = 2000): Promise<Array<{ property: Property; ownerId: string }>> {
    return (await this.deps.store.listPublished(limit)).map((p) => ({ property: PropertyService.toPublic(p), ownerId: p.ownerId }));
  }

  /** آمار علاقه‌مندی آگهی‌های مالک (فقط عدد) */
  async favoriteCounts(user: Viewer, ids: string[]): Promise<Record<string, number>> {
    const u = this.needUser(user);
    const mine = new Set((await this.deps.store.listByOwner(u.id)).map((p) => p.id));
    return this.deps.store.countFavoritesFor(ids.filter((i) => mine.has(i)));
  }

  async remove(user: Viewer, id: string): Promise<void> {
    const u = this.needUser(user);
    const p = await this.mustEdit(u, id);
    if (p.ownerId !== u.id) throw new PropertyError("FORBIDDEN", "فقط مالک آگهی می‌تواند آن را حذف کند.");
    for (const img of p.images) await this.deps.storage.delete(img.storageKey).catch(() => undefined);
    await this.deps.store.delete(p.id);
  }

  // ───── نظارت (UI در فاز ۷؛ منطق و دسترسی اکنون) ─────

  async moderate(user: Viewer, id: string, decision: "approve" | "reject" | "needs-info", note?: string): Promise<Property> {
    const u = this.needUser(user);
    requirePermission(u, "property:moderate");
    const p = await this.deps.store.get(id);
    if (!p) throw new PropertyError("NOT_FOUND", "آگهی پیدا نشد.");
    if (p.status !== "SUBMITTED") throw new PropertyError("CONFLICT", "فقط آگهی‌های در انتظار بررسی قابل تصمیم‌گیری هستند.");
    const cleanNote = (note ?? "").trim().slice(0, 500) || null;
    if (decision !== "approve" && !cleanNote) throw new PropertyError("VALIDATION", "برای رد یا درخواست اصلاح، توضیح لازم است.", { note: "توضیح را بنویسید." });
    const now = this.now();
    const patch = decision === "approve"
      ? { status: "PUBLISHED" as const, publishedAt: now, moderationNote: null }
      : { status: decision === "reject" ? ("REJECTED" as const) : ("NEEDS_INFO" as const), moderationNote: cleanNote };
    const updated = (await this.deps.store.update(id, patch, now)) as Property;
    await this.afterDecision(updated, decision, cleanNote, u);
    return updated;
  }

  /** آگهی‌های منتشرشده‌ی احتمالاً تکراریِ یک آگهی (فقط ناظر). */
  async duplicateSuspects(user: Viewer, id: string): Promise<Array<{ id: string; title: string; sameOwner: boolean }>> {
    requirePermission(this.needUser(user), "property:moderate");
    const p = await this.deps.store.get(id);
    if (!p) throw new PropertyError("NOT_FOUND", "آگهی پیدا نشد.");
    const pool = await this.deps.store.listPublished(2000);
    return findDuplicates(p, pool).slice(0, 10).map((o) => ({ id: o.id, title: o.title, sameOwner: o.ownerId === p.ownerId }));
  }

  /** شمارنده‌ی وضعیت‌ها (فقط عدد؛ برای آمار پنل مدیر) */
  countByStatus() { return this.deps.store.countByStatus(); }

  /** صف بررسی (فقط ناظر): آگهی‌های در انتظار، قدیمی‌ترین اول، با اطلاعات کامل */
  async listForModeration(user: Viewer, limit = 100): Promise<Property[]> {
    requirePermission(this.needUser(user), "property:moderate");
    return this.deps.store.listByStatus("SUBMITTED", Math.min(Math.max(limit, 1), 200));
  }

  /** جمع‌کردن آگهی منتشرشده (مثلاً پس از گزارش تخلف). فقط ناظر؛ توضیح اجباری؛ مالک می‌تواند اصلاح و دوباره ارسال کند. */
  async takeDown(user: Viewer, id: string, note: string): Promise<Property> {
    const u = this.needUser(user);
    requirePermission(u, "property:moderate");
    const p = await this.deps.store.get(id);
    if (!p) throw new PropertyError("NOT_FOUND", "آگهی پیدا نشد.");
    if (p.status !== "PUBLISHED") throw new PropertyError("CONFLICT", "فقط آگهی منتشرشده قابل جمع‌کردن است.");
    const clean = (note ?? "").trim().slice(0, 500);
    if (!clean) throw new PropertyError("VALIDATION", "برای جمع‌کردن آگهی، توضیح لازم است.", { note: "توضیح را بنویسید." });
    const updated = (await this.deps.store.update(id, { status: "REJECTED", moderationNote: clean, publishedAt: null }, this.now())) as Property;
    await this.afterDecision(updated, "take-down", clean, u);
    return updated;
  }

  /** آگهی‌های منتشرشده‌ی یک مالک/مشاور (نمای عمومی) */
  async listPublishedByOwner(ownerId: string, limit = 50): Promise<Property[]> {
    return (await this.deps.store.listPublished(500)).filter((p) => p.ownerId === ownerId).slice(0, limit).map(PropertyService.toPublic);
  }

  private async afterDecision(p: Property, decision: "approve" | "reject" | "needs-info" | "take-down", note: string | null, actor: User) {
    try { await this.deps.onDecision?.(p, decision, note, actor); } catch { /* best-effort */ }
  }

  // ───── تصاویر ─────

  async addImage(user: Viewer, propertyId: string, file: Buffer): Promise<PropertyImage> {
    const u = this.needUser(user);
    const p = await this.mustEdit(u, propertyId);
    if (p.images.length >= MAX_IMAGES_PER_PROPERTY) throw new PropertyError("LIMIT", `حداکثر ${MAX_IMAGES_PER_PROPERTY} تصویر مجاز است.`);
    const check = checkImage(file);
    if (!check.ok) throw new PropertyError("BAD_IMAGE", check.error);
    let processed: { data: Buffer; mime: string };
    try { processed = await this.process(file); } catch { throw new PropertyError("BAD_IMAGE", "تصویر معتبر نیست یا قابل پردازش نبود."); }
    const key = `properties/${p.id}/${randomUUID()}.webp`; // نام تصادفی؛ نام فایل کاربر هرگز استفاده نمی‌شود
    await this.deps.storage.put(key, processed.data, processed.mime);
    const nextOrder = p.images.reduce((m, i) => Math.max(m, i.sortOrder), -1) + 1;
    try {
      return await this.deps.store.addImage({ propertyId: p.id, storageKey: key, url: this.deps.storage.urlFor(key), sortOrder: nextOrder, mime: processed.mime, size: processed.data.length });
    } catch (e) {
      await this.deps.storage.delete(key).catch(() => undefined); // جلوگیری از فایل یتیم
      throw e;
    }
  }

  async removeImage(user: Viewer, propertyId: string, imageId: string): Promise<void> {
    const u = this.needUser(user);
    const p = await this.mustEdit(u, propertyId);
    const img = p.images.find((i) => i.id === imageId); // فقط تصویرِ «همین آگهی» (ضد IDOR)
    if (!img) throw new PropertyError("NOT_FOUND", "تصویر پیدا نشد.");
    await this.deps.store.deleteImage(img.id);
    await this.deps.storage.delete(img.storageKey).catch(() => undefined);
  }

  // ───── خواندن ─────

  /** نمای عمومی: آدرس و مختصات دقیق حذف می‌شود */
  static toPublic(p: Property): Property {
    return { ...p, address: null, lat: p.approxLat, lng: p.approxLng, ownerId: "" };
  }

  /** منتشرشده: برای همه (نمای عمومی). غیرمنتشر: فقط مالک یا ناظر (نمای کامل). وگرنه «پیدا نشد». */
  async getForViewer(user: Viewer, id: string): Promise<{ property: Property; isOwner: boolean; canSeePrivate: boolean } | null> {
    const p = await this.deps.store.get(id);
    if (!p) return null;
    const isOwner = !!user && user.status === "ACTIVE" && p.ownerId === user.id;
    const isModerator = can(user, "property:moderate");
    if (isOwner || isModerator) return { property: p, isOwner, canSeePrivate: true };
    if (p.status !== "PUBLISHED") return null;
    return { property: PropertyService.toPublic(p), isOwner: false, canSeePrivate: false };
  }

  /** مرجع حداقلی آگهی برای ماژول‌های دیگر (بازدید): فقط شناسه، عنوان، مالک و وضعیت */
  async getRef(id: string): Promise<{ id: string; title: string; ownerId: string; status: string } | null> {
    const p = await this.deps.store.get(id);
    return p ? { id: p.id, title: p.title, ownerId: p.ownerId, status: p.status } : null;
  }

  async listPublished(limit = 500): Promise<Property[]> {
    return (await this.deps.store.listPublished(limit)).map(PropertyService.toPublic);
  }

  async listMine(user: Viewer): Promise<Property[]> {
    return this.deps.store.listByOwner(this.needUser(user).id);
  }

  // ───── علاقه‌مندی ─────

  async toggleFavorite(user: Viewer, propertyId: string): Promise<boolean> {
    const u = this.needUser(user);
    requirePermission(u, "favorite:manage");
    const p = await this.deps.store.get(propertyId);
    if (!p || p.status !== "PUBLISHED") throw new PropertyError("NOT_FOUND", "آگهی پیدا نشد.");
    return this.deps.store.toggleFavorite(u.id, propertyId);
  }

  async favoriteIds(user: Viewer): Promise<Set<string>> {
    return user ? new Set(await this.deps.store.listFavoriteIds(user.id)) : new Set();
  }

  async listFavorites(user: Viewer): Promise<Property[]> {
    return (await this.deps.store.listFavorites(this.needUser(user).id)).map(PropertyService.toPublic);
  }

  // ───── داخلی ─────

  private needUser(user: Viewer): User {
    if (!user || user.status !== "ACTIVE") throw new PropertyError("UNAUTHENTICATED", "برای ادامه وارد شوید.");
    return user;
  }

  private validate(raw: Record<string, unknown>): PropertyInput {
    const r = validatePropertyInput(raw);
    if (!r.ok) throw new PropertyError("VALIDATION", "اطلاعات آگهی کامل یا معتبر نیست.", r.errors);
    return r.value;
  }

  /** وجود آگهی + دسترسی ویرایش. برای غیرمجاز، عمداً «پیدا نشد» می‌دهد تا وجود آگهی لو نرود. */
  private async mustEdit(u: User, id: string): Promise<Property> {
    const p = await this.deps.store.get(id);
    // فقط مالک (با دسترسی property:edit-own). ناظر فقط از مسیر moderate() تصمیم می‌گیرد و محتوا را تغییر نمی‌دهد.
    if (!p || p.ownerId !== u.id || !can(u, "property:edit-own")) throw new PropertyError("NOT_FOUND", "آگهی پیدا نشد.");
    return p;
  }

  private async refreshApprox(created: Property, input: PropertyInput): Promise<Property> {
    const a = approximateLocation(this.deps.secret, created.id, input.lat, input.lng);
    return (await this.deps.store.update(created.id, { approxLat: a.lat, approxLng: a.lng }, this.now())) as Property;
  }
}

export { ForbiddenError };
export type { Permission };
