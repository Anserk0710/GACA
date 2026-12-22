"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/prisma/db";
import { assertPermission } from "@/lib/auth/assert-permission";
import { createAuditLog } from "@/features/audit/create-audit-log";
import { employeeSchema, type EmployeeInput  } from "./schemas";
import { getActionErrorMessage, getPagination, getSafeOrderBy } from "@/features/master-data/shared/utils";
import type { ActionResult } from "@/types/action-result";
import type { DataGridQuery, DataGridResult } from "@/types/datagrid";

export type EmployeeRow = {
    id: string;
    employeeNumber: string | null;
    name: string;
    email: string | null;
    phone: string | null;
    jobTitle: string | null;
    branchId: string;
    branchCode: string;
    branchName: string;
    departmentId: string | null;
    departmentCode: string | null;
    departmentName: string | null;
    locationId: string | null;
    locationCode: string | null;
    locationName: string | null;
    userId: string | null;
    userEmail: string | null;
    isActive: boolean;
};

const employeePath = "/master-data/employees";
const allowedOrderFields = [
    "employeeNumber",
    "name",
    "email",
    "jobTitle",
    "isActive",
];

const employeeSelect = {
    id: true,
    employeeNumber: true,
    name: true,
    email: true,
    phone: true,
    jobTitle: true,
    branchId: true,
    departmentId: true,
    locationId: true,
    userId: true,
    isActive: true,
    branch: {
        select: {
            branchCode: true,
            name: true,
        },
    },
    department: {
        select: {
            departmentCode: true,
            name: true,
        },
    },
    location: {
        select: {
            locationCode: true,
            name: true,
        },
    },
    user: {
        select: {
            email: true,
        },
    },
} satisfies Prisma.EmployeeSelect;

async function validateEmployeeRelations(input: EmployeeInput, db: Prisma.TransactionClient) {
    const branch = await db.branch.findFirst({
        where: {
            id: input.branchId,
            isActive: true,
        },
        select: { id: true },
    });

    if (!branch) {
        throw new Error("BRANCH_NOT_FOUND");
    }

    if (input.departmentId) {
        const department = await db.department.findFirst({
            where: {
                id: input.departmentId,
                branchId: input.branchId,
                isActive: true,
            },
            select: { id: true },
        });

        if (!department) {
            throw new Error("DEPARTMENT_NOT_MATCH_BRANCH");
        }
    }

    if (input.locationId) {
        const location = await db.location.findFirst({
            where: {
                id: input.locationId,
                branchId: input.branchId,
                isActive: true,
            },
            select: { id: true },
        });

        if (!location) {
            throw new Error("LOCATION_NOT_MATCH_BRANCH");
        }
    }

    if (input.userId) {
        const user = await db.user.findFirst({
            where: {
                id: input.userId,
                status: "ACTIVE",
            },
            select: { id: true },
        });

        if (!user) {
            throw new Error("USER_NOT_FOUND")
        }
    }
}

function mapEmployeeRow(employee: Prisma.EmployeeGetPayload<{
    select: typeof employeeSelect;
}>): EmployeeRow {
    return {
    id: employee.id,
    employeeNumber: employee.employeeNumber,
    name: employee.name,
    email: employee.email,
    phone: employee.phone,
    jobTitle: employee.jobTitle,
    branchId: employee.branchId,
    branchCode: employee.branch.branchCode,
    branchName: employee.branch.name,
    departmentId: employee.departmentId,
    departmentCode: employee.department?.departmentCode ?? null,
    departmentName: employee.department?.name ?? null,
    locationId: employee.locationId,
    locationCode: employee.location?.locationCode ?? null,
    locationName: employee.location?.name ?? null,
    userId: employee.userId,
    userEmail: employee.user?.email ?? null,
    isActive: employee.isActive,
    };
}

export async function getEmployees(
    query: DataGridQuery,
): Promise<DataGridResult<EmployeeRow>> {
    await assertPermission("master_data_view");

    const parsed = getPagination(query);

    const where: Prisma.EmployeeWhereInput = {
        OR: parsed.search
            ? [
                {
                    employeeNumber: {
                        contains: parsed.search,
                    },
                },
                { name: { contains: parsed.search } },
                { email: { contains: parsed.search } },
                { phone: { contains: parsed.search } },
                {
                    jobTitle: {
                        contains: parsed.search,
                    },
                },
                {
                    branch : {
                        is: {
                            branchCode: {
                                contains: parsed.search,
                            },
                        },
                    },
                },
                {
                    department: {
                        is: {
                            departmentCode: {
                                contains: parsed.search,
                            },
                        },
                    },
                },
                {
                    location: {
                        is: {
                            locationCode: {
                                contains: parsed.search,
                            },
                        },
                    },
                },
            ]
        : undefined,
    };

    const [employees, total] = await Promise.all([
        db.employee.findMany({
            where,
            skip: parsed.skip,
            take: parsed.take,
            orderBy: getSafeOrderBy(
                parsed.orderBy,
                parsed.order,
                allowedOrderFields,
                "name",
            ),
            select: employeeSelect,
        }),
        db.employee.count({ where }),
    ]);

    return {
        rows: employees.map(mapEmployeeRow),
        total,
    };
}

export async function createEmployee(
    input: EmployeeInput,
): Promise<ActionResult> {
    try {
        const session = await assertPermission("master_data_manage");
        const parsed = employeeSchema.parse(input);

        const created = await db.$transaction(async (tx) => {
          await validateEmployeeRelations(parsed, tx);

          const created = await tx.employee.create({
              data: {
                  employeeNumber: parsed.employeeNumber,
                  name: parsed.name,
                  email: parsed.email,
                  phone: parsed.phone,
                  jobTitle: parsed.jobTitle,
                  branchId: parsed.branchId,
                  departmentId: parsed.departmentId,
                  locationId: parsed.locationId,
                  userId: parsed.userId,
                  isActive: true,
              },
          });

          await createAuditLog({
              userId: session.user.id,
              action: "CREATE",
              tableName: "employees",
              recordId: created.id,
              newValue: created,
          }, tx);
          return created;
        });

        revalidatePath(employeePath);

        return {
            success: true,
            message: "Karyawan/PIC berhasil dibuat.",
            data: created,
        };
    } catch (error) {
        return {
            success: false,
            message: getActionErrorMessage(error),
        };
    }
}

export async function updateEmployee(
    id: string,
    input: EmployeeInput,
): Promise<ActionResult> {
    try {
        const session = await assertPermission("master_data_manage");
        const parsed = employeeSchema.parse(input);

        const updated = await db.$transaction(async (tx) => {
          await validateEmployeeRelations(parsed, tx);

          const oldValue = await tx.employee.findUniqueOrThrow({
              where: { id },
          });

          const updated = await tx.employee.update({
              where: { id },
              data: {
                  employeeNumber: parsed.employeeNumber,
                  name: parsed.name,
                  email: parsed.email,
                  phone: parsed.phone,
                  jobTitle: parsed.jobTitle,
                  branchId: parsed.branchId,
                  departmentId: parsed.departmentId,
                  locationId: parsed.locationId,
                  userId: parsed.userId,
              },
          });

          await createAuditLog({
              userId: session.user.id,
              action: "UPDATE",
              tableName: "employees",
              recordId: updated.id,
              oldValue,
              newValue: updated,
          }, tx);
          return updated;
        });

        revalidatePath(employeePath);

        return {
            success: true,
            message: "Karyawan/PIC berhasil diperbarui.",
            data: updated,
        };
    } catch (error) {
        return {
            success: false,
            message: getActionErrorMessage(error),
        };
    }
}

export async function deactivateEmployee(id: string): Promise<ActionResult> {
    try {
        const session = await assertPermission("master_data_manage");

        const updated = await db.$transaction(async (tx) => {
          const oldValue = await tx.employee.findUniqueOrThrow({
              where: { id },
          });

          const updated = await tx.employee.update({
              where: { id },
              data: { isActive: false},
          });

          await createAuditLog({
              userId: session.user.id,
              action: "UPDATE",
              tableName: "employees",
              recordId: updated.id,
              oldValue,
              newValue: updated,
          }, tx);
          return updated;
        });

        revalidatePath(employeePath);

        return {
            success: true,
            message: "Karyawan/PIC berhasil dinonaktifkan.",
            data: updated,
        };
    } catch (error) {
        return {
            success: false,
            message: getActionErrorMessage(error),
        };
    }
}