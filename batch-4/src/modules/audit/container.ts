import { isLiveData } from "../property/container";
import { AuditService } from "./service";
import { InMemoryAuditStore } from "./memory-store";
import type { AuditStore } from "./types";

const g = globalThis as unknown as { __khAudit?: AuditService };

export async function getAuditService(): Promise<AuditService> {
  if (g.__khAudit) return g.__khAudit;
  const store: AuditStore = isLiveData() ? new (await import("./prisma-store")).PrismaAuditStore() : new InMemoryAuditStore();
  return (g.__khAudit = new AuditService(store));
}
