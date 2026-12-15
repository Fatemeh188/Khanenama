import type { User } from "../auth/types";
import { requirePermission } from "../rbac/permissions";
import { AppointmentError } from "../appointment/types";
import { PropertyError } from "../property/types";
import { evaluatePrice } from "./evaluate";
import type { EvaluationStore, SavedEvaluation } from "./evaluation-store";
import { parseEvaluationInput } from "./input";
import type { EvaluationResult, EvaluationSubject, PricedListing } from "./types";

export const MAX_SAVED_PER_USER = 50;

export interface EvaluationDeps {
  store: EvaluationStore;
  loadListings: () => Promise<PricedListing[]>;
  now?: () => Date;
}

export class EvaluationService {
  private readonly now: () => Date;
  constructor(private readonly deps: EvaluationDeps) { this.now = deps.now ?? (() => new Date()); }

  /** بررسی بدون ذخیره (برای همه، حتی بدون ورود) */
  async evaluate(subject: EvaluationSubject): Promise<EvaluationResult> {
    return evaluatePrice(subject, await this.deps.loadListings());
  }

  /** ذخیره‌ی بررسی: ورودی خام دوباره اعتبارسنجی و نتیجه روی سرور محاسبه می‌شود (به نتیجه‌ی کلاینت اعتماد نمی‌شود). */
  async save(user: User | null | undefined, raw: Record<string, unknown>): Promise<SavedEvaluation> {
    if (!user || user.status !== "ACTIVE") throw new AppointmentError("UNAUTHENTICATED", "برای ذخیره‌ی بررسی وارد شوید.");
    requirePermission(user, "price-evaluation:request");
    const parsed = parseEvaluationInput(raw);
    if (!parsed.ok) throw new PropertyError("VALIDATION", "اطلاعات ورودی معتبر نیست.", parsed.errors);
    if ((await this.deps.store.countByUser(user.id)) >= MAX_SAVED_PER_USER) throw new PropertyError("LIMIT", `حداکثر ${MAX_SAVED_PER_USER} بررسی ذخیره‌شده مجاز است. موارد قدیمی را حذف کنید.`);
    const result = await this.evaluate(parsed.value);
    return this.deps.store.create(user.id, parsed.value, result, this.now());
  }

  list(user: User, limit = 50) { return this.deps.store.listByUser(user.id, Math.min(Math.max(limit, 1), MAX_SAVED_PER_USER)); }

  async remove(user: User, id: string): Promise<void> {
    if (!(await this.deps.store.delete(user.id, String(id).slice(0, 64)))) throw new PropertyError("NOT_FOUND", "مورد پیدا نشد.");
  }
}
