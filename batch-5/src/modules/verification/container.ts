import { InMemoryVerificationStore, type VerificationStore } from "./index";

const g = globalThis as unknown as { __khVerif?: VerificationStore };
export async function getVerificationStore(): Promise<VerificationStore> {
  if (g.__khVerif) return g.__khVerif;
  return (g.__khVerif = process.env.DATABASE_URL ? new (await import("./prisma-store")).PrismaVerificationStore() : new InMemoryVerificationStore());
}
