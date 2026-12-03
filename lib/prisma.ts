import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { setDefaultResultOrder } from "node:dns";

if (process.platform === "win32") {
  setDefaultResultOrder("ipv4first");
}

// Runtime queries prefer the pooled URL; PRISMA_DATABASE_URL is reserved for direct migrations.
const connectionString =
  process.env.DATABASE_URL || process.env.PRISMA_DATABASE_URL;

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
