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
          { name: { contains: parsed.search } },
          { email: { contains: parsed.search } },
          { employee: { name: { contains: parsed.search } } },
          { employee: { employeeNumber: { contains: parsed.search } } },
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

    const passwordHash = await hashPassword(parsed.password);
    const safeCreated = await db.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: parsed.name,
          email: parsed.email,
          passwordHash,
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
      }, tx);
      return safeCreated;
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

async function changeUser(
  actorId: string,
  id: string,
  data: Pick<User, "status"> & Partial<Pick<User, "name" | "email" | "role" | "passwordHash">>,
) {
  return db.$transaction(async (tx) => {
    // Lock both accounts in a stable order before checking the acting admin.
    const accounts = await tx.$queryRaw<Pick<User, "id" | "role" | "status">[]>`
      SELECT id, role, status FROM User WHERE id IN (${actorId}, ${id}) ORDER BY id FOR UPDATE
    `;
    const actor = accounts.find((account) => account.id === actorId);
    if (actor?.status !== "ACTIVE" || actor.role !== "SUPER_ADMIN")
      throw new Error("FORBIDDEN");
    const old = await tx.user.findUniqueOrThrow({ where: { id } });
    if (old.id === actorId && (data.status !== "ACTIVE" || data.role !== "SUPER_ADMIN"))
      throw new Error("CANNOT_DEACTIVATE_SELF");

    const updated = sanitizeUserAuditValue(await tx.user.update({ where: { id }, data }));
    await createAuditLog({
      userId: actorId,
      action: "UPDATE",
      tableName: "users",
      recordId: updated.id,
      oldValue: sanitizeUserAuditValue(old),
      newValue: updated,
    }, tx);
    return updated;
  });
}

export async function updateUser(id: string, input: UserInput): Promise<ActionResult<SafeUser>> {
  try {
    const session = await assertPermission("users_manage");
    const parsed = userSchema.parse(input);

    const { password, ...data } = parsed;
    const safeUpdated = await changeUser(session.user.id, id, {
      ...data,
      ...(password && { passwordHash: await hashPassword(password) }),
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

    const safeUpdated = await changeUser(session.user.id, id, { status: "INACTIVE" });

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