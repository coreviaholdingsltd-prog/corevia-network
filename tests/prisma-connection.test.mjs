import test from "node:test";
import assert from "node:assert/strict";
import {
  getPrismaConnectionString,
  shouldRunPrismaMigrations,
} from "../lib/prisma-connection.mjs";

test("unverified Preview cannot connect to a configured Production database", () => {
  const env = {
    VERCEL_ENV: "preview",
    DATABASE_URL: "postgresql://prod-pooler.example/neondb",
    PRISMA_DATABASE_URL: "postgresql://prod-direct.example/neondb",
  };
  const url = new URL(getPrismaConnectionString(env));
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.port, "1");
  assert.equal(shouldRunPrismaMigrations(env), false);
});

test("isolated Preview prefers its pooled application URL after explicit isolation confirmation", () => {
  const env = {
    VERCEL_ENV: "preview",
    COREVIA_PREVIEW_DB_ISOLATED: "true",
    DATABASE_URL: "postgresql://preview-pooler.example/neondb",
    PRISMA_DATABASE_URL: "postgresql://preview-direct.example/neondb",
  };
  assert.equal(getPrismaConnectionString(env), env.DATABASE_URL);
  assert.equal(shouldRunPrismaMigrations(env), true);
});

test("isolated Preview falls back to its direct URL when pooled URL is absent", () => {
  const env = {
    VERCEL_ENV: "preview",
    COREVIA_PREVIEW_DB_ISOLATED: "true",
    PRISMA_DATABASE_URL: "postgresql://preview-direct.example/neondb",
  };
  assert.equal(getPrismaConnectionString(env), env.PRISMA_DATABASE_URL);
});

test("Production keeps the pooled DATABASE_URL and runs migrations", () => {
  const env = {
    VERCEL_ENV: "production",
    DATABASE_URL: "postgresql://prod-pooler.example/neondb",
    PRISMA_DATABASE_URL: "postgresql://prod-direct.example/neondb",
  };
  assert.equal(getPrismaConnectionString(env), env.DATABASE_URL);
  assert.equal(shouldRunPrismaMigrations(env), true);
});

test("legacy PostgreSQL SSL aliases are made explicitly verify-full", () => {
  for (const sslMode of ["prefer", "require", "verify-ca"]) {
    const env = {
      VERCEL_ENV: "production",
      DATABASE_URL: `postgresql://prod-pooler.example/neondb?sslmode=${sslMode}`,
    };
    const url = new URL(getPrismaConnectionString(env));
    assert.equal(url.searchParams.get("sslmode"), "verify-full");
  }
});

test("Preview SSL aliases are normalized without changing its selected database", () => {
  const env = {
    VERCEL_ENV: "preview",
    COREVIA_PREVIEW_DB_ISOLATED: "true",
    DATABASE_URL: "postgresql://preview-pooler.example/neondb?sslmode=require",
  };
  const url = new URL(getPrismaConnectionString(env));
  assert.equal(url.hostname, "preview-pooler.example");
  assert.equal(url.searchParams.get("sslmode"), "verify-full");
});

test("CI and local builds still run migrations against their configured database", () => {
  assert.equal(shouldRunPrismaMigrations({}), true);
  assert.equal(
    getPrismaConnectionString({ DATABASE_URL: "postgresql://local.example/neondb" }),
    "postgresql://local.example/neondb",
  );
});
