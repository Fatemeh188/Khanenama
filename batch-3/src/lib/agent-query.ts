import { toEnglishDigits } from "./format/digits";
import type { DemoAgent } from "@/data/demo/types";

export type AgentSort = "rating" | "experience" | "listings";
export const AGENT_SORT_LABEL: Record<AgentSort, string> = { rating: "بیشترین امتیاز", experience: "بیشترین سابقه", listings: "بیشترین آگهی" };
type Service = DemoAgent["services"][number];
const SERVICES: Service[] = ["sale", "rent", "invest"];

export interface AgentFilters { neighborhood?: string; minRating?: number; minExperience?: number; services: Service[]; sort: AgentSort }
type Raw = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const num = (v: string | undefined) => { const n = Number(toEnglishDigits(v ?? "").trim()); return v && Number.isFinite(n) && n >= 0 ? n : undefined; };

export function parseAgentParams(raw: Raw): AgentFilters {
  const sort = first(raw.sort) as AgentSort | undefined;
  const services = ([] as string[]).concat(raw.service ?? []);
  return {
    neighborhood: first(raw.neighborhood)?.trim() || undefined,
    minRating: num(first(raw.rating)),
    minExperience: num(first(raw.experience)),
    services: SERVICES.filter((s) => services.includes(s)),
    sort: sort && sort in AGENT_SORT_LABEL ? sort : "rating",
  };
}

export function queryAgents(all: DemoAgent[], f: AgentFilters): DemoAgent[] {
  return all
    .filter((a) =>
      (!f.neighborhood || a.neighborhoods.includes(f.neighborhood)) &&
      (f.minRating === undefined || a.rating >= f.minRating) &&
      (f.minExperience === undefined || a.experienceYears >= f.minExperience) &&
      f.services.every((s) => a.services.includes(s)))
    .sort((a, b) => {
      if (f.sort === "experience") return b.experienceYears - a.experienceYears;
      if (f.sort === "listings") return b.activeListings - a.activeListings;
      return b.rating - a.rating || b.reviewCount - a.reviewCount;
    });
}
