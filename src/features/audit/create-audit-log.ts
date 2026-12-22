import { headers } from "next/headers";

import { Prisma, type AuditAction } from "@/generated/prisma/client";
import { db } from "@/lib/prisma/db";

type CreateAuditLogInput = {
  userId?: string | null;
  action: AuditAction;
  tableName: string;
  recordId?: string | null;
  oldValue?: unknown;
  newValue?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
};

type RequestContext = {
  ipAddress: string | null;
  userAgent: string | null;
};

function toJsonValue(value: unknown): Prisma.InputJsonValue | undefined {
  if (value === undefined) return undefined;

  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function getFirstHeaderValue(value: string | null) {
  if (!value) return null;

  const firstValue = value
    .split(",")
    .map((item) => item.trim())
    .find(Boolean);

  return firstValue ?? null;
}

function normalizeIpAddress(value: string | null) {
  if (!value) return null;

  const cleanedValue = getFirstHeaderValue(value);
  if (!cleanedValue) return null;

  // IPv6 localhost sering muncul saat development lokal.
  if (cleanedValue === "::1") return "127.0.0.1";

  // Format IPv4-mapped IPv6, contoh: ::ffff:127.0.0.1
  if (cleanedValue.startsWith("::ffff:")) {
    return cleanedValue.replace("::ffff:", "");
  }

  return cleanedValue;
}

export async function getRequestContext(): Promise<RequestContext> {
  try {
    const headerStore = await headers();

    const forwardedFor = headerStore.get("x-forwarded-for");
    const realIp = headerStore.get("x-real-ip");
    const cfConnectingIp = headerStore.get("cf-connecting-ip");
    const trueClientIp = headerStore.get("true-client-ip");
    const vercelForwardedFor = headerStore.get("x-vercel-forwarded-for");

    const ipAddress =
      normalizeIpAddress(forwardedFor) ??
      normalizeIpAddress(vercelForwardedFor) ??
      normalizeIpAddress(realIp) ??
      normalizeIpAddress(cfConnectingIp) ??
      normalizeIpAddress(trueClientIp);

    const userAgent = headerStore.get("user-agent");

    return {
      ipAddress: ipAddress?.slice(0, 191) ?? null,
      userAgent: userAgent?.trim().slice(0, 191) || null,
    };
  } catch {
    return {
      ipAddress: null,
      userAgent: null,
    };
  }
}

export async function createAuditLog(
  input: CreateAuditLogInput,
  client: Prisma.TransactionClient = db,
) {
  const requestContext = await getRequestContext();

  await client.auditLog.create({
    data: {
      userId: input.userId ?? null,
      action: input.action,
      tableName: input.tableName,
      recordId: input.recordId ?? null,
      oldValue: toJsonValue(input.oldValue),
      newValue: toJsonValue(input.newValue),
      ipAddress: (input.ipAddress ?? requestContext.ipAddress)?.slice(0, 191),
      userAgent: (input.userAgent ?? requestContext.userAgent)?.slice(0, 191),
    },
  });
}
