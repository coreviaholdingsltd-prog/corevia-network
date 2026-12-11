import "dotenv/config";
import { defineConfig } from "prisma/config";

const configuredDatabaseUrl =
  process.env.DATABASE_URL || process.env.PRISMA_DATABASE_URL;

if (!configuredDatabaseUrl) {
  throw new Error("PRISMA_DATABASE_URL or DATABASE_URL must be configured.");
}

// Neon pooled endpoints include "-pooler" in the hostname. Prisma Migrate
// requires a direct connection, while application runtime traffic can use
// the pooled DATABASE_URL. Derive the direct host without changing credentials.
function getMigrationDatabaseUrl(connectionString: string): string {
  const url = new URL(connectionString);
  url.hostname = url.hostname.replace("-pooler.", ".");
  if (!url.searchParams.has("connect_timeout")) {
    url.searchParams.set("connect_timeout", "15");
  }
  return url.toString();
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: getMigrationDatabaseUrl(configuredDatabaseUrl),
  },
});
