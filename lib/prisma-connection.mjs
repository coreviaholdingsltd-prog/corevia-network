const PREVIEW_DATABASE_DISABLED_URL =
  "postgresql://preview-disabled:preview-disabled@127.0.0.1:1/preview_disabled";

export function isPreviewDatabaseIsolationConfirmed(env) {
  return env.COREVIA_PREVIEW_DB_ISOLATED === "true";
}

export function shouldRunPrismaMigrations(env) {
  return env.VERCEL_ENV !== "preview" || isPreviewDatabaseIsolationConfirmed(env);
}

function normalizePostgresSslMode(connectionString) {
  const url = new URL(connectionString);
  const sslMode = url.searchParams.get("sslmode")?.toLowerCase();

  if (["prefer", "require", "verify-ca"].includes(sslMode)) {
    url.searchParams.set("sslmode", "verify-full");
  }

  return url.toString();
}

function getMigrationDatabaseUrl(connectionString) {
  const url = new URL(normalizePostgresSslMode(connectionString));
  url.hostname = url.hostname.replace("-pooler.", ".");
  if (!url.searchParams.has("connect_timeout")) {
    url.searchParams.set("connect_timeout", "15");
  }
  return url.toString();
}

export function getPrismaConnectionString(env) {
  if (env.VERCEL_ENV === "preview") {
    if (!isPreviewDatabaseIsolationConfirmed(env)) {
      return PREVIEW_DATABASE_DISABLED_URL;
    }
    const previewUrl = env.DATABASE_URL || PREVIEW_DATABASE_DISABLED_URL;
    return normalizePostgresSslMode(previewUrl);
  }
  const configuredUrl = env.DATABASE_URL || env.PRISMA_DATABASE_URL;
  return configuredUrl ? normalizePostgresSslMode(configuredUrl) : configuredUrl;
}

export function getPrismaMigrationConnectionString(env) {
  if (env.VERCEL_ENV === "preview") {
    if (!isPreviewDatabaseIsolationConfirmed(env)) {
      return PREVIEW_DATABASE_DISABLED_URL;
    }
    if (!env.DATABASE_URL) {
      throw new Error(
        "An isolated Preview requires DATABASE_URL; PRISMA_DATABASE_URL is not accepted as a fallback.",
      );
    }
    return getMigrationDatabaseUrl(env.DATABASE_URL);
  }

  const configuredUrl = env.DATABASE_URL || env.PRISMA_DATABASE_URL;
  if (!configuredUrl) {
    throw new Error("DATABASE_URL or PRISMA_DATABASE_URL must be configured.");
  }
  return getMigrationDatabaseUrl(configuredUrl);
}
