"use server";

import { Prisma, type AuditAction } from "@/generated/prisma/client";
import { assertPermission } from "@/lib/auth/assert-permission";
import {
  getPagination,
  getSafeOrderBy,
} from "@/features/master-data/shared/utils";
import { db } from "@/lib/prisma/db";
import type { DataGridQuery, DataGridResult } from "@/types/datagrid";

export type AuditLogQuery = DataGridQuery & {
  action?: AuditAction | "";
  tableName?: string;
};

export type AuditLogRow = {
  id: string;
  action: AuditAction;
  tableName: string;
  recordId: string | null;
  oldValue: unknown | null;
  newValue: unknown | null;
  ipAddress: string | null;
  userAgent: string | null;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  createdAt: string;
};

const allowedOrderFields = [
  "createdAt",
  "action",
  "tableName",
  "recordId",
  "ipAddress",
] as const;

const auditLogSelect = {
  id: true,
  action: true,
  tableName: true,
  recordId: true,
  oldValue: true,
  newValue: true,
  ipAddress: true,
  userAgent: true,
  userId: true,
  createdAt: true,
  user: {
    select: {
      name: true,
      email: true,
    },
  },
} satisfies Prisma.AuditLogSelect;

type AuditLogPayload = Prisma.AuditLogGetPayload<{
  select: typeof auditLogSelect;
}>;

function mapAuditLogRow(log: AuditLogPayload): AuditLogRow {
  return {
    id: log.id,
    action: log.action,
    tableName: log.tableName,
    recordId: log.recordId,
    oldValue: log.oldValue,
    newValue: log.newValue,
    ipAddress: log.ipAddress,
    userAgent: log.userAgent,
    userId: log.userId,
    userName: log.user?.name ?? null,
    userEmail: log.user?.email ?? null,
    createdAt: log.createdAt.toISOString(),
  };
}

export async function getAuditLogs(
  query: AuditLogQuery,
): Promise<DataGridResult<AuditLogRow>> {
  await assertPermission("audit_logs_view");

  const parsed = getPagination(query);

  const search = parsed.search?.trim() ?? "";
  const action = query.action || undefined;
  const tableName = query.tableName?.trim() || undefined;

  const where: Prisma.AuditLogWhereInput = {
    action,
    tableName,
    OR: search
      ? [
          { tableName: { contains: search, mode: "insensitive" } },
          { recordId: { contains: search, mode: "insensitive" } },
          { ipAddress: { contains: search, mode: "insensitive" } },
          { userAgent: { contains: search, mode: "insensitive" } },
          { user: { name: { contains: search, mode: "insensitive" } } },
          { user: { email: { contains: search, mode: "insensitive" } } },
        ]
      : undefined,
  };

  const [rows, total] = await Promise.all([
    db.auditLog.findMany({
      where,
      skip: parsed.skip,
      take: parsed.take,
      orderBy: getSafeOrderBy(
        parsed.orderBy,
        parsed.order,
        allowedOrderFields,
        "createdAt",
      ),
      select: auditLogSelect,
    }),
    db.auditLog.count({ where }),
  ]);

  return {
    rows: rows.map(mapAuditLogRow),
    total,
  };
}

export async function getAuditLogTableOptions(): Promise<string[]> {
  await assertPermission("audit_logs_view");

  const rows = await db.auditLog.findMany({
    distinct: ["tableName"],
    orderBy: {
      tableName: "asc",
    },
    select: {
      tableName: true,
    },
  });

  return rows.map((row) => row.tableName);
}