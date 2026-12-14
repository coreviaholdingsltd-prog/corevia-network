const PREVIEW_DATABASE_DISABLED_URL =
  "postgresql://preview-disabled:preview-disabled@127.0.0.1:1/preview_disabled";

export function isPreviewDatabaseIsolationConfirmed(env) {
  return env.COREVIA_PREVIEW_DB_ISOLATED === "true";
}

export function shouldRunPrismaMigrations(env) {
  return env.VERCEL_ENV !== "preview" || isPreviewDatabaseIsolationConfirmed(env);
}

export function getPrismaConnectionString(env) {
  if (env.VERCEL_ENV === "preview") {
    if (!isPreviewDatabaseIsolationConfirmed(env)) {
      return PREVIEW_DATABASE_DISABLED_URL;
    }
    return env.PRISMA_DATABASE_URL || env.DATABASE_URL || PREVIEW_DATABASE_DISABLED_URL;
  }
  return env.DATABASE_URL || env.PRISMA_DATABASE_URL;
}
