import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { setDefaultResultOrder } from "node:dns";

if (process.platform === "win32") {
  setDefaultResultOrder("ipv4first");
}

// Use the same database target as Prisma Migrate. DATABASE_URL may point to a
// different Neon branch; preferring it can leave runtime queries without newly
// deployed tables even after a successful production migration.
const connectionString =
  process.env.PRISMA_DATABASE_URL || process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("PRISMA_DATABASE_URL or DATABASE_URL is not configured for Prisma.");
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
