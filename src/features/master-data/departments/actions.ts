"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/prisma/db";
import { assertPermission } from "@/lib/auth/assert-permission";
import { createAuditLog } from "@/features/audit/create-audit-log";
import { departmentSchema, type DepartmentInput } from "@/features/master-data/departments/schemas";
import { getActionErrorMessage, getPagination, getSafeOrderBy } from "@/features/master-data/shared/utils";
import type { ActionResult } from "@/types/action-result";
import type { DataGridQuery, DataGridResult } from "@/types/datagrid";

export type DepartmentRow = {
    id: string;
    branchId: string;
    branchCode: string;
    departmentCode: string;
    name: string;
    description: string | null;
    isActive: boolean;
};

const allowedOrderFields = ["departmentCode", "name", "isActive"];
const departmentPath = "/master-data/departments";
const departmentSelect = {
    id: true,
    branchId: true,
    departmentCode: true,
    name: true,
    description: true,
    isActive: true,
    branch: {
        select: {
            branchCode: true,
        },
    },
} satisfies Prisma.DepartmentSelect;

export async function getDepartments(
    query: DataGridQuery,
): Promise<DataGridResult<DepartmentRow>> {
    await assertPermission("master_data_view");

    const parsed = getPagination(query);

    const where: Prisma.DepartmentWhereInput = {
        OR: parsed.search
            ? [
                { departmentCode: { contains: parsed.search } },
                { name: { contains: parsed.search } },
                { description: { contains: parsed.search } },
                {
                    branch: {
                        is: {
                            branchCode: {
                                contains: parsed.search,
                            },
                        },
                    },
                },
            ]
            : undefined,
    };

    const [departments, total] = await Promise.all([
        db.department.findMany({
            where,
            skip: parsed.skip,
            take: parsed.take,
            orderBy: getSafeOrderBy(
                parsed.orderBy,
                parsed.order,
                allowedOrderFields,
                "departmentCode",
            ),
            select: departmentSelect,
        }),
        db.department.count({ where }),
    ]);

    const rows = departments.map((department) => ({
        id: department.id,
        branchId: department.branchId,
        branchCode: department.branch.branchCode,
        departmentCode: department.departmentCode,
        name: department.name,
        description: department.description,
        isActive: department.isActive,
    }));

    return { rows, total };
}

export async function createDepartment(
    input: DepartmentInput,
): Promise<ActionResult<DepartmentRow>> {
    try {
        const session = await assertPermission("master_data_manage");
        const parsed = departmentSchema.parse(input);

        const row = await db.$transaction(async (tx) => {
          await tx.branch.findUniqueOrThrow({
              where: { id: parsed.branchId },
          });

          const created = await tx.department.create({
              data: {
                  ...parsed,
                  isActive: true,
              },
              select: departmentSelect,
          });

          const row: DepartmentRow = {
              id: created.id,
              branchId: created.branchId,
              branchCode: created.branch.branchCode,
              departmentCode: created.departmentCode,
              name: created.name,
              description: created.description,
              isActive: created.isActive,
          };

          await createAuditLog({
              userId: session.user.id,
              action: "CREATE",
              tableName: "departments",
              recordId: row.id,
              newValue: row,
          }, tx);
          return row;
        });

        revalidatePath(departmentPath);
        revalidatePath("/assets/create");

        return {
            success: true,
            message: "Departemen berhasil dibuat.",
            data: row,
        };
    } catch (error) {
        return {
            success: false,
            message: getActionErrorMessage(error),
        };
    }
}

export async function updateDepartment(
    id: string,
    input: DepartmentInput,
): Promise<ActionResult> {
    try {
        const session = await assertPermission("master_data_manage");
        const parsed = departmentSchema.parse(input);

        const updated = await db.$transaction(async (tx) => {
          await tx.branch.findUniqueOrThrow({
              where: { id: parsed.branchId },
          });

          const oldValue = await tx.department.findUniqueOrThrow({
              where: { id },
          });

          const updated = await tx.department.update({
              where: { id },
              data: parsed,
          });

          await createAuditLog({
              userId: session.user.id,
              action: "UPDATE",
              tableName: "departments",
              recordId: updated.id,
              oldValue,
              newValue: updated,
          }, tx);
          return updated;
        });

        revalidatePath(departmentPath);

        return {
            success: true,
            message: "Departemen berhasil diperbarui.",
            data: updated,
        };
    } catch (error) {
        return {
            success: false,
            message: getActionErrorMessage(error),
        };
    }
}

export async function deactivateDepartment(id: string): Promise<ActionResult> {
    try {
        const session = await assertPermission("master_data_manage");

        const updated = await db.$transaction(async (tx) => {
          const oldValue = await tx.department.findUniqueOrThrow({
              where: { id },
          });

          const updated = await tx.department.update({
              where: { id },
              data: { isActive: false },
          });

          await createAuditLog({
              userId: session.user.id,
              action: "UPDATE",
              tableName: "departments",
              recordId: updated.id,
              oldValue,
              newValue: updated,
          }, tx);
          return updated;
        });

        revalidatePath(departmentPath);

        return {
            success: true,
            message: "Departemen berhasil dinonaktifkan.",
            data: updated,
        };
    } catch (error) {
        return {
            success: false,
            message: getActionErrorMessage(error),
        };
    }
}