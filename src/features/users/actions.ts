"use server";

import { revalidatePath } from "next/cache";

import { Prisma, type User, type UserRole, type UserStatus } from "@/generated/prisma/client";
import { assertPermission } from "@/lib/auth/assert-permission";
import { db } from "@/lib/prisma/db";
import { hashPassword } from "@/lib/security/password";
import { createAuditLog } from "@/features/audit/create-audit-log";
import { userSchema, type UserInput } from "@/features/users/schemas";
import {
  getActionErrorMessage,
  getPagination,
  getSafeOrderBy,
} from "@/features/master-data/shared/utils";
import type { ActionResult } from "@/types/action-result";
import type { DataGridQuery, DataGridResult } from "@/types/datagrid";

export type UserRow = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  employeeName: string | null;
  employeeNumber: string | null;
  lastLoginAt: Date | null;
};

type SafeUser = Omit<User, "passwordHash">;

const userPath = "/users";
const allowedOrderFields = ["name", "email", "role", "status", "lastLoginAt"] as const;

const userSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  lastLoginAt: true,
  employee: {
    select: {
      name: true,
      employeeNumber: true,
    },
  },
} satisfies Prisma.UserSelect;

type UserPayload = Prisma.UserGetPayload<{ select: typeof userSelect }>;

function mapUserRow(user: UserPayload): UserRow {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    employeeName: user.employee?.name ?? null,
    employeeNumber: user.employee?.employeeNumber ?? null,
    lastLoginAt: user.lastLoginAt ?? null,
  };
}

function sanitizeUserAuditValue(user: User): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function getUsers(query: DataGridQuery): Promise<DataGridResult<UserRow>> {
  await assertPermission("users_view");
  const parsed = getPagination(query);

  const where: Prisma.UserWhereInput = {
    OR: parsed.search
      ? [
          { name: { contains: parsed.search, mode: "insensitive" } },
          { email: { contains: parsed.search, mode: "insensitive" } },
          { employee: { name: { contains: parsed.search, mode: "insensitive" } } },
          { employee: { employeeNumber: { contains: parsed.search, mode: "insensitive" } } },
        ]
      : undefined,
  };

  const [users, total] = await Promise.all([
    db.user.findMany({
      where,
      skip: parsed.skip,
      take: parsed.take,
      orderBy: getSafeOrderBy(parsed.orderBy, parsed.order, allowedOrderFields, "name"),
      select: userSelect,
    }),
    db.user.count({ where }),
  ]);

  return { rows: users.map(mapUserRow), total };
}

export async function createUser(input: UserInput): Promise<ActionResult<SafeUser>> {
  try {
    const session = await assertPermission("users_manage");
    const parsed = userSchema.parse(input);

    if (!parsed.password) {
      throw new Error("PASSWORD_REQUIRED");
    }

    const created = await db.user.create({
      data: {
        name: parsed.name,
        email: parsed.email,
        passwordHash: await hashPassword(parsed.password),
        role: parsed.role,
        status: parsed.status,
      },
    });

    const safeCreated = sanitizeUserAuditValue(created);

    await createAuditLog({
      userId: session.user.id,
      action: "CREATE",
      tableName: "users",
      recordId: created.id,
      newValue: safeCreated,
    });

    revalidatePath(userPath);

    return {
      success: true,
      message: "Pengguna berhasil dibuat.",
      data: safeCreated,
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function updateUser(id: string, input: UserInput): Promise<ActionResult<SafeUser>> {
  try {
    const session = await assertPermission("users_manage");
    const parsed = userSchema.parse(input);

    const oldValue = await db.user.findUniqueOrThrow({
      where: { id },
    });

    const data: Prisma.UserUpdateInput = {
      name: parsed.name,
      email: parsed.email,
      role: parsed.role,
      status: parsed.status,
    };

    if (parsed.password) {
      data.passwordHash = await hashPassword(parsed.password);
    }

    const updated = await db.user.update({
      where: { id },
      data,
    });

    const safeUpdated = sanitizeUserAuditValue(updated);

    await createAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      tableName: "users",
      recordId: updated.id,
      oldValue: sanitizeUserAuditValue(oldValue),
      newValue: safeUpdated,
    });

    revalidatePath(userPath);

    return {
      success: true,
      message: "Pengguna berhasil diperbarui.",
      data: safeUpdated,
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function deactivateUser(id: string): Promise<ActionResult<SafeUser>> {
  try {
    const session = await assertPermission("users_manage");

    if (session.user.id === id) {
      throw new Error("CANNOT_DEACTIVATE_SELF");
    }

    const oldValue = await db.user.findUniqueOrThrow({
      where: { id },
    });

    const updated = await db.user.update({
      where: { id },
      data: { status: "INACTIVE" },
    });

    const safeUpdated = sanitizeUserAuditValue(updated);

    await createAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      tableName: "users",
      recordId: updated.id,
      oldValue: sanitizeUserAuditValue(oldValue),
      newValue: safeUpdated,
    });

    revalidatePath(userPath);

    return {
      success: true,
      message: "Pengguna berhasil dinonaktifkan.",
      data: safeUpdated,
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}