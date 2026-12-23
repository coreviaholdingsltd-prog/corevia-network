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

  // pg-connection-string currently treats these modes as verify-full.
  // Make that behavior explicit so a future major-version change cannot
  // silently weaken certificate/hostname verification.
  if (["prefer", "require", "verify-ca"].includes(sslMode)) {
    url.searchParams.set("sslmode", "verify-full");
  }

  return url.toString();
}

export function getPrismaConnectionString(env) {
  if (env.VERCEL_ENV === "preview") {
    if (!isPreviewDatabaseIsolationConfirmed(env)) {
      return PREVIEW_DATABASE_DISABLED_URL;
    }
    // Preview application traffic prefers Neon’s pooled endpoint. The
    // migration config independently derives a direct endpoint from
    // DATABASE_URL. Keep the direct Preview URL as a compatibility fallback.
    const previewUrl =
      env.DATABASE_URL || env.PRISMA_DATABASE_URL || PREVIEW_DATABASE_DISABLED_URL;
    return normalizePostgresSslMode(previewUrl);
  }
  const configuredUrl = env.DATABASE_URL || env.PRISMA_DATABASE_URL;
  return configuredUrl ? normalizePostgresSslMode(configuredUrl) : configuredUrl;
}
