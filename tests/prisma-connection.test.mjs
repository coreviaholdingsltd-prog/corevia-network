import test from "node:test";
import assert from "node:assert/strict";
import { getPrismaConnectionString } from "../lib/prisma-connection.mjs";

test("Preview runtime uses the direct migration URL when both URLs exist", () => {
  assert.equal(
    getPrismaConnectionString({ VERCEL_ENV: "preview", DATABASE_URL: "pooled-preview", PRISMA_DATABASE_URL: "direct-preview" }),
    "direct-preview",
  );
});

test("Production runtime keeps the pooled DATABASE_URL", () => {
  assert.equal(
    getPrismaConnectionString({ VERCEL_ENV: "production", DATABASE_URL: "pooled-production", PRISMA_DATABASE_URL: "direct-production" }),
    "pooled-production",
  );
});

test("falls back when only one database URL is configured", () => {
  assert.equal(getPrismaConnectionString({ VERCEL_ENV: "preview", DATABASE_URL: "pooled-only" }), "pooled-only");
  assert.equal(getPrismaConnectionString({ VERCEL_ENV: "production", PRISMA_DATABASE_URL: "direct-only" }), "direct-only");
});
