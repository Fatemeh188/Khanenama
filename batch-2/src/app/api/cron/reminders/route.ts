import { timingSafeEqual } from "node:crypto";
import { toErrorResponse } from "@/lib/api-handler";
import { getAppointmentService, getNotificationService } from "@/modules/appointment/container";
import { getPropertyService, isLiveData } from "@/modules/property/container";
import { getSavedSearchService } from "@/modules/saved-search/container";
import { toListing } from "@/modules/property/listing-map";
import { getPoiIndex } from "@/modules/poi/container";
import { logError } from "@/lib/logger";

export const dynamic = "force-dynamic";

function authorized(req: Request, secret: string): boolean {
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return given.length === want.length && timingSafeEqual(given, want);
}

async function runSearchAlerts() {
  const [props, searches, notifications] = await Promise.all([getPropertyService(), getSavedSearchService(), getNotificationService()]);
  const rows = await props.publishedForAlerts();
  const candidates = rows.flatMap(({ property, ownerId }) => (property.publishedAt ? [{ listing: toListing(property), publishedAt: property.publishedAt, ownerId }] : []));
  const poi = getPoiIndex();
  return searches.runAlerts(candidates, (n) => notifications.notify(n).then(() => undefined), poi.available ? poi.nearest : undefined);
}

/** Vercel Cron هدر `Authorization: Bearer $CRON_SECRET` می‌فرستد. بدون CRON_SECRET این مسیر غیرفعال است (۵۰۳). */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return Response.json({ ok: false, error: "disabled" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  if (!authorized(req, secret)) return Response.json({ ok: false, error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  // دو کار مستقل: شکست یکی نباید دیگری را متوقف کند
  const [rem, exp, alerts] = await Promise.allSettled([
    getAppointmentService().then((s) => s.sendReminders()),
    isLiveData() ? getPropertyService().then((s) => s.expireStale()) : Promise.resolve({ expired: 0, warned: 0 }),
    isLiveData() ? runSearchAlerts() : Promise.resolve({ checked: 0, notified: 0 }),
  ]);
  if (alerts.status === "rejected") logError("cron.search-alerts", alerts.reason);
  if (rem.status === "rejected") logError("cron.reminders", rem.reason);
  if (exp.status === "rejected") logError("cron.expire", exp.reason);
  if (rem.status === "rejected" && exp.status === "rejected") return toErrorResponse(rem.reason);
  return Response.json({ ok: rem.status === "fulfilled" && exp.status === "fulfilled", sent: rem.status === "fulfilled" ? rem.value : null, ...(exp.status === "fulfilled" ? exp.value : {}), alerts: alerts.status === "fulfilled" ? alerts.value : null }, { headers: { "Cache-Control": "no-store" } });
}
