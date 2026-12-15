import { getNeighborhood } from "../../data/neighborhoods";
import type { PropertyKind, TransactionType } from "../../data/demo/types";
import { LIMITS, toNumber } from "../property/validation";
import type { EvaluationSubject } from "./types";

const KINDS: PropertyKind[] = ["apartment", "villa", "land", "commercial"];
const TRANSACTIONS: TransactionType[] = ["SALE", "RENT", "FULL_DEPOSIT"];

/** ورودی بررسی قیمت. مبلغ بر حسب «میلیون تومان» گرفته می‌شود (ارقام فارسی و اعشار مجاز). */
export function parseEvaluationInput(raw: Record<string, unknown>): { ok: true; value: EvaluationSubject } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const one = (v: unknown) => (Array.isArray(v) ? v[0] : v);
  const kind = KINDS.find((k) => k === one(raw.kind));
  const transaction = TRANSACTIONS.find((t) => t === one(raw.transaction));
  const nbName = one(raw.neighborhood);
  const nb = typeof nbName === "string" ? getNeighborhood(nbName) : undefined;
  if (!kind) errors.kind = "نوع ملک را انتخاب کنید.";
  if (!transaction) errors.transaction = "نوع معامله را انتخاب کنید.";
  if (!nb) errors.neighborhood = "محله را از فهرست انتخاب کنید.";

  const int = (key: string, label: string, [min, max]: readonly [number, number]) => {
    const n = toNumber(one(raw[key]));
    if (n === null) { errors[key] = `${label} را وارد کنید.`; return 0; }
    if (Number.isNaN(n) || !Number.isInteger(n) || n < min || n > max) { errors[key] = `${label} باید عددی صحیح بین ${min} و ${max} باشد.`; return 0; }
    return n;
  };
  const area = int("area", "متراژ", LIMITS.area);
  const bedrooms = int("bedrooms", "اتاق خواب", LIMITS.bedrooms);
  const age = int("age", "سن بنا", LIMITS.age);

  const mv = toNumber(one(raw.value));
  let value = 0;
  if (mv === null) errors.value = "مبلغ را وارد کنید.";
  else if (Number.isNaN(mv) || mv <= 0) errors.value = "مبلغ باید عددی مثبت (به میلیون تومان) باشد.";
  else {
    value = Math.round(mv * 1_000_000);
    const range = transaction === "SALE" ? LIMITS.price : transaction === "RENT" ? LIMITS.monthlyRent : LIMITS.deposit;
    if (value < range[0] || value > range[1]) errors.value = "مبلغ خارج از بازه‌ی معقول است.";
  }
  if (Object.keys(errors).length || !kind || !transaction || !nb) return { ok: false, errors };
  return { ok: true, value: { transaction, kind, neighborhood: nb.name, district: nb.district, area, bedrooms, age, value } };
}

/**
 * شناسه‌ی آگهی از «لینک آگهی خانه‌نما» یا خود شناسه. هیچ درخواست شبکه‌ای به لینک زده نمی‌شود (ضد SSRF)؛
 * فقط الگوی مسیر `/properties/<id>` خوانده می‌شود و لینک دامنه‌ی دیگر رد می‌شود.
 */
export function parseListingRef(input: string, ownHost: string | null): { ok: true; id: string } | { ok: false; error: string } {
  const v = input.trim().slice(0, 300);
  if (!v) return { ok: false, error: "لینک یا شناسه‌ی آگهی را وارد کنید." };
  if (/^[A-Za-z0-9_-]{1,64}$/.test(v)) return { ok: true, id: v };
  let path = v;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) {
    let u: URL;
    try { u = new URL(v); } catch { return { ok: false, error: "لینک نامعتبر است." }; }
    if (!ownHost || u.host.toLowerCase() !== ownHost.toLowerCase()) return { ok: false, error: "فقط لینک آگهی‌های خانه‌نما پشتیبانی می‌شود. برای سایت‌های دیگر از «ورود دستی» استفاده کنید." };
    path = u.pathname;
  }
  const m = /^\/properties\/([A-Za-z0-9_-]{1,64})\/?$/.exec(path.split(/[?#]/)[0] ?? "");
  return m ? { ok: true, id: m[1] as string } : { ok: false, error: "لینک آگهی خانه‌نما شناخته نشد. نمونه: /properties/…" };
}
