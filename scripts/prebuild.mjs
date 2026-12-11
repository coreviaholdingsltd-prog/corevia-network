import { spawnSync } from "node:child_process";
import { shouldRunPrismaMigrations } from "../lib/prisma-connection.mjs";

if (!shouldRunPrismaMigrations(process.env)) {
  console.log(
    "Skipping Prisma migrations: Preview database isolation is not explicitly confirmed.",
  );
  process.exit(0);
}

const command = process.platform === "win32" ? "npx.cmd" : "npx";
const result = spawnSync(command, ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

if (result.error) {
  console.error("Prisma migration command failed to start:", result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
