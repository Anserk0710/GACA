import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const databaseUrl = process.env.DATABASE_URL!;

if (!databaseUrl) {
    throw new Error("Missing DATABASE_URL environment variable");
}

const adapter = new PrismaPg({
    connectionString: databaseUrl,
});

const globalForPrisma = globalThis as unknown as {
    db?: PrismaClient;
};

export const db =
    globalForPrisma.db ??
    new PrismaClient({
        adapter,
    });

if (process.env.NODE_ENV !== "production") {
    globalForPrisma.db = db;
}