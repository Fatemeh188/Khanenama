import type { Role, User } from "../auth/types";

export type Permission =
  | "favorite:manage"
  | "appointment:request"
  | "review:write"
  | "price-evaluation:request"
  | "property:create"
  | "property:edit-own"
  | "appointment:manage-own"
  | "property:moderate"
  | "agent:verify"
  | "report:handle"
  | "evaluation:review"
  | "user:manage"
  | "role:assign"
  | "audit:read"
  | "settings:manage";

const BASE: Permission[] = ["favorite:manage", "appointment:request", "review:write", "price-evaluation:request"];

/**
 * نگاشت نقش → دسترسی. هر نقش صریحاً فهرست خودش را دارد (بدون ارث‌بری ضمنی):
 * مدیر (ADMIN) خودکار دسترسی ناظر ندارد و بالعکس؛ جدا بودن این دو عمدی است.
 */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  USER: BASE,
  OWNER: [...BASE, "property:create", "property:edit-own", "appointment:manage-own"],
  AGENT: [...BASE, "property:create", "property:edit-own", "appointment:manage-own"],
  MODERATOR: [...BASE, "property:moderate", "agent:verify", "report:handle", "evaluation:review"],
  ADMIN: [...BASE, "user:manage", "role:assign", "audit:read", "settings:manage"],
};

export class ForbiddenError extends Error {
  constructor(public readonly permission: Permission) {
    super("دسترسی کافی برای این عملیات ندارید.");
    this.name = "ForbiddenError";
  }
}

type Subject = Pick<User, "roles" | "status"> | null | undefined;

export function can(user: Subject, permission: Permission): boolean {
  if (!user || user.status !== "ACTIVE") return false;
  return user.roles.some((r) => ROLE_PERMISSIONS[r]?.includes(permission));
}

/** برای استفاده در لایه‌ی service: قبل از هر عملیات حساس صدا زده می‌شود (نه فقط در UI). */
export function requirePermission(user: Subject, permission: Permission): void {
  if (!can(user, permission)) throw new ForbiddenError(permission);
}

/** ویرایش آگهی: مالک آگهی با «property:edit-own»، یا ناظر با «property:moderate». */
export function canEditProperty(user: (Subject & { id: string }) | null | undefined, property: { ownerId: string }): boolean {
  if (!user) return false;
  return (can(user, "property:edit-own") && property.ownerId === user.id) || can(user, "property:moderate");
}

export const ROLE_LABEL: Record<Role, string> = {
  USER: "کاربر",
  OWNER: "مالک",
  AGENT: "مشاور",
  MODERATOR: "ناظر",
  ADMIN: "مدیر",
};
