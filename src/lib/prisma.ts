import { PrismaClient } from "@prisma/client";

function resolvePostgresUrl(): string | undefined {
  // Prefer pooled PgBouncer URLs first for serverless function efficiency
  const candidates = [
    process.env.POSTGRES_PRISMA_URL,
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRES_URL_NON_POOLING,
  ];
  return candidates.find(
    (v) => typeof v === "string" && (v.startsWith("postgresql://") || v.startsWith("postgres://"))
  );
}

const resolvedUrl = resolvePostgresUrl();

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(resolvedUrl ? { datasources: { db: { url: resolvedUrl } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

globalForPrisma.prisma = prisma;
