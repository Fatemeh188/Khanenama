export type AgentStatus = "PENDING" | "VERIFIED" | "REJECTED";
export const AGENT_STATUS_LABEL: Record<AgentStatus, string> = { PENDING: "در انتظار تأیید ناظر", VERIFIED: "تأییدشده", REJECTED: "ردشده" };
export type AgentService = "sale" | "rent" | "invest";
export const AGENT_SERVICES: AgentService[] = ["sale", "rent", "invest"];

export interface AgentProfile {
  id: string;
  userId: string;
  displayName: string;
  agency: string | null;
  bio: string;
  experienceYears: number;
  neighborhoods: string[];
  services: AgentService[];
  /** شماره‌ی پروانه/کد صنفی — خصوصی؛ فقط برای مالک پروفایل و ناظر */
  licenseNo: string;
  status: AgentStatus;
  reviewNote: string | null;
  createdAt: Date;
  updatedAt: Date;
  verifiedAt: Date | null;
}

export type AgentInput = Pick<AgentProfile, "displayName" | "agency" | "bio" | "experienceYears" | "neighborhoods" | "services" | "licenseNo">;

export interface AgentStore {
  getByUser(userId: string): Promise<AgentProfile | null>;
  getById(id: string): Promise<AgentProfile | null>;
  upsert(userId: string, input: AgentInput, status: AgentStatus, now: Date): Promise<AgentProfile>;
  update(userId: string, patch: Partial<Pick<AgentProfile, "status" | "reviewNote" | "verifiedAt" | "agency" | "bio" | "experienceYears" | "neighborhoods" | "services">>, now: Date): Promise<AgentProfile | null>;
  listByStatus(status: AgentStatus, limit: number): Promise<AgentProfile[]>;
}

export type AgentErrorCode = "VALIDATION" | "NOT_FOUND" | "UNAUTHENTICATED" | "CONFLICT";
export class AgentError extends Error {
  constructor(public readonly code: AgentErrorCode, message: string, public readonly fields?: Record<string, string>) { super(message); this.name = "AgentError"; }
}

/** نمای عمومی مشاور تأییدشده (بدون شناسه‌ی کاربر و شماره‌ی پروانه) */
export interface PublicAgent {
  id: string;
  displayName: string;
  agency: string | null;
  bio: string;
  experienceYears: number;
  neighborhoods: string[];
  services: AgentService[];
  activeListings: number;
}
