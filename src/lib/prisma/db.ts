import { Prisma, PrismaClient } from "@/generated/prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const databaseUrl = process.env.DATABASE_URL!;

if (!databaseUrl) {
  throw new Error("Missing DATABASE_URL environment variable");
}

function createPrismaClient() {
  const url = new URL(databaseUrl);
  const adapter = new PrismaMariaDb({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    connectionLimit: 5,
    connectTimeout: 30_000,
    acquireTimeout: 30_000,
  });
  return new PrismaClient({ adapter });
}

const schemaSignature = [
  Prisma.prismaVersion.client,
  ...Object.entries(Prisma)
    .filter(([key]) => key.endsWith("ScalarFieldEnum"))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(
      ([key, fields]) =>
        `${key}:${Object.keys(fields as Record<string, string>)
          .sort()
          .join(",")}`,
    ),
].join("|");

const globalForPrisma = globalThis as unknown as {
  db?: PrismaClient;
  dbSchemaSignature?: string;
};

function getPrismaClient() {
  if (process.env.NODE_ENV === "production") {
    return createPrismaClient();
  }

  if (
    globalForPrisma.db &&
    globalForPrisma.dbSchemaSignature === schemaSignature
  ) {
    return globalForPrisma.db;
  }

  if (globalForPrisma.db) {
    void globalForPrisma.db.$disconnect().catch(() => {});
  }

  const client = createPrismaClient();
  globalForPrisma.db = client;
  globalForPrisma.dbSchemaSignature = schemaSignature;
  return client;
}

export const db = getPrismaClient();