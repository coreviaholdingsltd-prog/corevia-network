import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { setDefaultResultOrder } from "node:dns";
import { getPrismaConnectionString } from "@/lib/prisma-connection.mjs";

if (process.platform === "win32") {
  setDefaultResultOrder("ipv4first");
}

// Preview uses the direct migration URL to avoid a stale pooled Preview URL.
// Production keeps the pooled DATABASE_URL for normal application traffic.
const connectionString = getPrismaConnectionString(process.env);

if (!connectionString) {
  throw new Error("DATABASE_URL is not configured for Prisma.");
}

const adapter = new PrismaPg({
  connectionString,
  connectionTimeoutMillis: 30_000,
  idleTimeoutMillis: 10_000,
  max: 10,
});

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
