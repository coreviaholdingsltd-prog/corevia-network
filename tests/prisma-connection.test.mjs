import test from "node:test";
import assert from "node:assert/strict";
import {
  getPrismaConnectionString,
  getPrismaMigrationConnectionString,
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

test("unverified Preview migration config never selects a Production direct URL", () => {
  const env = {
    VERCEL_ENV: "preview",
    DATABASE_URL: "postgresql://prod-pooler.example/neondb",
    PRISMA_DATABASE_URL: "postgresql://prod-direct.example/neondb",
  };
  const url = new URL(getPrismaMigrationConnectionString(env));
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.port, "1");
});

test("isolated Preview prefers its pooled application URL for runtime traffic", () => {
  const env = {
    VERCEL_ENV: "preview",
    COREVIA_PREVIEW_DB_ISOLATED: "true",
    DATABASE_URL: "postgresql://preview-pooler.example/neondb",
    PRISMA_DATABASE_URL: "postgresql://production-direct.example/neondb",
  };
  assert.equal(getPrismaConnectionString(env), env.DATABASE_URL);
  assert.equal(shouldRunPrismaMigrations(env), true);
});

test("isolated Preview migrations derive the direct endpoint from DATABASE_URL only", () => {
  const env = {
    VERCEL_ENV: "preview",
    COREVIA_PREVIEW_DB_ISOLATED: "true",
    DATABASE_URL: "postgresql://preview-pooler.example/neondb",
    PRISMA_DATABASE_URL: "postgresql://production-direct.example/neondb",
  };
  const url = new URL(getPrismaMigrationConnectionString(env));
  assert.equal(url.hostname, "preview.example");
  assert.equal(url.searchParams.get("connect_timeout"), "15");
});

test("isolated Preview refuses to fall back to PRISMA_DATABASE_URL", () => {
  const env = {
    VERCEL_ENV: "preview",
    COREVIA_PREVIEW_DB_ISOLATED: "true",
    PRISMA_DATABASE_URL: "postgresql://production-direct.example/neondb",
  };
  assert.throws(
    () => getPrismaMigrationConnectionString(env),
    /isolated Preview requires DATABASE_URL/,
  );
});

test("Production keeps DATABASE_URL as migration source when both URLs exist", () => {
  const env = {
    VERCEL_ENV: "production",
    DATABASE_URL: "postgresql://prod-pooler.example/neondb",
    PRISMA_DATABASE_URL: "postgresql://other-direct.example/neondb",
  };
  const url = new URL(getPrismaMigrationConnectionString(env));
  assert.equal(url.hostname, "prod.example");
});

test("isolated Preview runtime refuses to fall back to PRISMA_DATABASE_URL", () => {
  const env = {
    VERCEL_ENV: "preview",
    COREVIA_PREVIEW_DB_ISOLATED: "true",
    PRISMA_DATABASE_URL: "postgresql://production-direct.example/neondb",
  };
  const url = new URL(getPrismaConnectionString(env));
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.port, "1");
});

test("Production keeps the pooled DATABASE_URL for runtime traffic", () => {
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
