export function getPrismaConnectionString(env) {
  if (env.VERCEL_ENV === "preview") {
    return env.PRISMA_DATABASE_URL || env.DATABASE_URL;
  }
  return env.DATABASE_URL || env.PRISMA_DATABASE_URL;
}
