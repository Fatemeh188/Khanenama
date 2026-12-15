import { NEIGHBORHOOD_NAMES } from "../../data/neighborhoods";
import { toEnglishDigits } from "../../lib/format/digits";
import { cleanText, toNumber } from "../property/validation";
import { AGENT_SERVICES, type AgentInput, type AgentService } from "./types";

export function validateAgentInput(raw: Record<string, unknown>): { ok: true; value: AgentInput } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const displayName = cleanText(raw.displayName, 60);
  if (displayName.length < 2 || /[<>]/.test(displayName)) errors.displayName = "نام باید بین ۲ تا ۶۰ نویسه باشد.";
  const agency = cleanText(raw.agency, 60) || null;
  if (agency && /[<>]/.test(agency)) errors.agency = "نام آژانس نامعتبر است.";
  const bio = cleanText(raw.bio, 600);
  if (bio.length < 20) errors.bio = "معرفی دست‌کم ۲۰ نویسه باشد.";
  if (/[<>]/.test(bio)) errors.bio = "نمادهای نامجاز در معرفی وجود دارد.";
  const exp = toNumber(raw.experienceYears);
  if (exp === null || Number.isNaN(exp) || !Number.isInteger(exp) || exp < 0 || exp > 60) errors.experienceYears = "سابقه باید عددی صحیح بین ۰ و ۶۰ باشد.";
  const nbs = ([] as unknown[]).concat(raw.neighborhoods ?? []).filter((x): x is string => typeof x === "string");
  const neighborhoods = [...new Set(nbs.filter((n) => (NEIGHBORHOOD_NAMES as readonly string[]).includes(n)))];
  if (neighborhoods.length < 1 || neighborhoods.length > 5) errors.neighborhoods = "۱ تا ۵ محله انتخاب کنید.";
  const sv = ([] as unknown[]).concat(raw.services ?? []);
  const services = AGENT_SERVICES.filter((s) => sv.includes(s)) as AgentService[];
  if (services.length < 1) errors.services = "دست‌کم یک نوع خدمت انتخاب کنید.";
  const licenseNo = toEnglishDigits(cleanText(raw.licenseNo, 30)).toUpperCase();
  if (!/^[A-Z0-9\-\/]{4,30}$/.test(licenseNo)) errors.licenseNo = "شماره‌ی پروانه ۴ تا ۳۰ نویسه (حرف/عدد/خط تیره) باشد.";
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { displayName, agency, bio, experienceYears: exp as number, neighborhoods, services, licenseNo } };
}
