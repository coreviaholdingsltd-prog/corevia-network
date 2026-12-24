import "dotenv/config";
import { defineConfig } from "prisma/config";
import { getPrismaMigrationConnectionString } from "./lib/prisma-connection.mjs";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: getPrismaMigrationConnectionString(process.env),
  },
});
