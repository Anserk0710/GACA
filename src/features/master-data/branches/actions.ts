"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import { assertPermission } from "@/lib/auth/assert-permission";
import { db } from "@/lib/prisma/db";
import { createAuditLog } from "@/features/audit/create-audit-log";
import { branchSchema, type BranchInput } from "@/features/master-data/branches/schemas";
import {
  getActionErrorMessage,
  getPagination,
  getSafeOrderBy,
} from "@/features/master-data/shared/utils";
import type { ActionResult } from "@/types/action-result";
import type { DataGridQuery, DataGridResult } from "@/types/datagrid";

export type BranchRow = {
  id: string;
  branchCode: string;
  name: string;
  address: string | null;
  city: string | null;
  province: string | null;
  phone: string | null;
  isActive: boolean;
};

const allowedOrderFields = ["branchCode", "name", "city", "province", "isActive"] as const;
const branchPath = "/master-data/branches";

const branchSelect = {
  id: true,
  branchCode: true,
  name: true,
  address: true,
  city: true,
  province: true,
  phone: true,
  isActive: true,
} satisfies Prisma.BranchSelect;

export async function getBranches(query: DataGridQuery): Promise<DataGridResult<BranchRow>> {
  await assertPermission("master_data_view");

  const parsed = getPagination(query);

  const where: Prisma.BranchWhereInput = {
    OR: parsed.search
      ? [
          { branchCode: { contains: parsed.search } },
          { name: { contains: parsed.search } },
          { city: { contains: parsed.search } },
          { province: { contains: parsed.search } },
        ]
      : undefined,
  };

  const [rows, total] = await Promise.all([
    db.branch.findMany({
      where,
      skip: parsed.skip,
      take: parsed.take,
      orderBy: getSafeOrderBy(parsed.orderBy, parsed.order, allowedOrderFields, "branchCode"),
      select: branchSelect,
    }),
    db.branch.count({ where }),
  ]);

  return { rows, total };
}

export async function createBranch(input: BranchInput): Promise<ActionResult<BranchRow>> {
  try {
    const session = await assertPermission("master_data_manage");
    const parsed = branchSchema.parse(input);

    const created = await db.$transaction(async (tx) => {
      const created = await tx.branch.create({
        data: {
          ...parsed,
          isActive: true,
        },
        select: branchSelect,
      });

      await createAuditLog({
        userId: session.user.id,
        action: "CREATE",
        tableName: "branches",
        recordId: created.id,
        newValue: created,
      }, tx);
      return created;
    });

    revalidatePath(branchPath);
    revalidatePath("/assets/create");

    return {
      success: true,
      message: "Cabang berhasil dibuat.",
      data: created,
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function updateBranch(id: string, input: BranchInput): Promise<ActionResult<BranchRow>> {
  try {
    const session = await assertPermission("master_data_manage");
    const parsed = branchSchema.parse(input);

    const updated = await db.$transaction(async (tx) => {
      const oldValue = await tx.branch.findUniqueOrThrow({
        where: { id },
      });

      const updated = await tx.branch.update({
        where: { id },
        data: parsed,
        select: branchSelect,
      });

      await createAuditLog({
        userId: session.user.id,
        action: "UPDATE",
        tableName: "branches",
        recordId: updated.id,
        oldValue,
        newValue: updated,
      }, tx);
      return updated;
    });

    revalidatePath(branchPath);

    return {
      success: true,
      message: "Cabang berhasil diperbarui.",
      data: updated,
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function deactivateBranch(id: string): Promise<ActionResult<BranchRow>> {
  try {
    const session = await assertPermission("master_data_manage");

    const updated = await db.$transaction(async (tx) => {
      const oldValue = await tx.branch.findUniqueOrThrow({
        where: { id },
      });

      const updated = await tx.branch.update({
        where: { id },
        data: { isActive: false },
        select: branchSelect,
      });

      await createAuditLog({
        userId: session.user.id,
        action: "UPDATE",
        tableName: "branches",
        recordId: updated.id,
        oldValue,
        newValue: updated,
      }, tx);
      return updated;
    });

    revalidatePath(branchPath);

    return {
      success: true,
      message: "Cabang berhasil dinonaktifkan.",
      data: updated,
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}