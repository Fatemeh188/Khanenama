import { cookies } from "next/headers";
import { getAuth, SESSION_COOKIE, authConfigError } from "./container";
import type { User } from "./types";

/** کاربر فعلی در Server Component / Route Handler؛ بدون نشست معتبر → null. */
export async function getCurrentUser(): Promise<User | null> {
  if (authConfigError()) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const { service } = await getAuth();
  return service.getUserFromToken(token);
}

/** فقط فیلدهای ایمن برای ارسال به مرورگر */
export function publicUser(u: User) {
  return { id: u.id, phone: u.phone, name: u.name, roles: u.roles };
}
