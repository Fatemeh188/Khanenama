import { logError } from "../../lib/logger";
import { requirePermission } from "../rbac/permissions";
import type { User } from "../auth/types";
import { AUDIT_ACTIONS, type AuditAction, type AuditEntry, type AuditFilter, type AuditMetaValue, type AuditStore, type NewAuditEntry } from "./types";

const FORBIDDEN_KEYS = /phone|mobile|otp|code|token|secret|password|cookie|session|license/i;

/** فقط کلیدهای مجاز، مقدار ساده و کوتاه؛ داده‌ی حساس هرگز وارد دفتر نمی‌شود. */
export function sanitizeMeta(meta: Record<string, unknown> | undefined): Record<string, AuditMetaValue> {
  const out: Record<string, AuditMetaValue> = {};
  let n = 0;
  for (const [k, v] of Object.entries(meta ?? {})) {
    if (n >= 12) break;
    if (!/^[A-Za-z][A-Za-z0-9_]{0,30}$/.test(k) || FORBIDDEN_KEYS.test(k)) continue;
    if (typeof v === "string") out[k] = v.replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, 200);
    else if (typeof v === "number" && Number.isFinite(v)) out[k] = v;
    else if (typeof v === "boolean" || v === null) out[k] = v;
    else continue;
    n++;
  }
  return out;
}

export interface AuditInput { actor: Pick<User, "id" | "roles">; action: AuditAction; targetType: NewAuditEntry["targetType"]; targetId: string; meta?: Record<string, unknown> }

export class AuditService {
  constructor(private readonly store: AuditStore, private readonly now: () => Date = () => new Date()) {}

  /** ثبت مطمئن: در صورت شکست پرتاب می‌کند (برای اقدامات مدیر، «اول ثبت، بعد اجرا»). */
  record(i: AuditInput): Promise<AuditEntry> {
    return this.store.append({ actorId: i.actor.id, actorRoles: [...i.actor.roles].sort().join(","), action: i.action, targetType: i.targetType, targetId: String(i.targetId).slice(0, 64), meta: sanitizeMeta(i.meta) }, this.now());
  }

  /** ثبت بهترین‌تلاش (برای اقدامات ناظر که پس از اجرا ثبت می‌شوند): شکست، اقدام اصلی را خراب نمی‌کند ولی در لاگ سرور می‌آید. */
  async recordSafe(i: AuditInput): Promise<void> {
    try { await this.record(i); } catch (e) { logError("audit.record", e, { action: i.action }); }
  }

  /** خواندن فقط برای مدیر (audit:read) */
  async list(user: User | null | undefined, filter: AuditFilter = {}, page = 1, pageSize = 50): Promise<{ items: AuditEntry[]; total: number; page: number; pageSize: number }> {
    requirePermission(user, "audit:read");
    const size = Math.min(Math.max(Math.floor(pageSize) || 50, 1), 100);
    const p = Math.max(Math.floor(page) || 1, 1);
    const f: AuditFilter = {};
    if (filter.action && AUDIT_ACTIONS.includes(filter.action)) f.action = filter.action;
    if (filter.actorId) f.actorId = String(filter.actorId).slice(0, 64);
    if (filter.targetId) f.targetId = String(filter.targetId).slice(0, 64);
    const r = await this.store.list(f, size, (p - 1) * size);
    return { ...r, page: p, pageSize: size };
  }
}
