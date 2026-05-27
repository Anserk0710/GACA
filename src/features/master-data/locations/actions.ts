"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/prisma/db";
import { assertPermission } from "@/lib/auth/assert-permission";
import { createAuditLog } from "@/features/audit/create-audit-log";
import {
  locationSchema,
  type LocationInput,
} from "@/features/master-data/locations/schemas";
import {
  getActionErrorMessage,
  getPagination,
  getSafeOrderBy,
} from "@/features/master-data/shared/utils";
import type { ActionResult } from "@/types/action-result";
import type { DataGridQuery, DataGridResult } from "@/types/datagrid";

export type LocationRow = {
  id: string;
  branchId: string;
  branchCode: string;
  locationCode: string;
  name: string;
  floor: string | null;
  room: string | null;
  description: string | null;
  isActive: boolean;
};

const allowedOrderFields = ["locationCode", "name", "floor", "room", "isActive"];

export async function getLocations(
  query: DataGridQuery,
): Promise<DataGridResult<LocationRow>> {
  await assertPermission("master_data_view");

  const parsed = getPagination(query);

  const where = {
    OR: parsed.search
      ? [
          { locationCode: { contains: parsed.search, mode: "insensitive" as const } },
          { name: { contains: parsed.search, mode: "insensitive" as const } },
          { floor: { contains: parsed.search, mode: "insensitive" as const } },
          { room: { contains: parsed.search, mode: "insensitive" as const } },
          { branch: { branchCode: { contains: parsed.search, mode: "insensitive" as const } } },
        ]
      : undefined,
  };

  const [rows, total] = await Promise.all([
    db.location.findMany({
      where,
      skip: parsed.skip,
      take: parsed.take,
      orderBy: getSafeOrderBy(
        parsed.orderBy,
        parsed.order,
        allowedOrderFields,
        "locationCode",
      ),
      include: {
        branch: {
          select: {
            branchCode: true,
          },
        },
      },
    }),
    db.location.count({ where }),
  ]);

  return {
    rows: rows.map((row) => ({
      id: row.id,
      branchId: row.branchId,
      branchCode: row.branch.branchCode,
      locationCode: row.locationCode,
      name: row.name,
      floor: row.floor,
      room: row.room,
      description: row.description,
      isActive: row.isActive,
    })),
    total,
  };
}

export async function createLocation(input: LocationInput): Promise<ActionResult> {
  try {
    const session = await assertPermission("master_data_manage");
    const parsed = locationSchema.parse(input);

    await db.branch.findUniqueOrThrow({
      where: { id: parsed.branchId },
    });

    const created = await db.location.create({
      data: {
        ...parsed,
        isActive: true,
      },
    });

    await createAuditLog({
      userId: session.user.id,
      action: "CREATE",
      tableName: "locations",
      recordId: created.id,
      newValue: created,
    });

    revalidatePath("/master-data/locations");

    return {
      success: true,
      message: "Lokasi berhasil dibuat.",
      data: created,
    };
  } catch (error) {
    return { success: false, message: getActionErrorMessage(error) };
  }
}

export async function updateLocation(
  id: string,
  input: LocationInput,
): Promise<ActionResult> {
  try {
    const session = await assertPermission("master_data_manage");
    const parsed = locationSchema.parse(input);

    const oldValue = await db.location.findUniqueOrThrow({
      where: { id },
    });

    const updated = await db.location.update({
      where: { id },
      data: parsed,
    });

    await createAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      tableName: "locations",
      recordId: updated.id,
      oldValue,
      newValue: updated,
    });

    revalidatePath("/master-data/locations");

    return {
      success: true,
      message: "Lokasi berhasil diperbarui.",
      data: updated,
    };
  } catch (error) {
    return { success: false, message: getActionErrorMessage(error) };
  }
}

export async function deactivateLocation(id: string): Promise<ActionResult> {
  try {
    const session = await assertPermission("master_data_manage");

    const oldValue = await db.location.findUniqueOrThrow({
      where: { id },
    });

    const updated = await db.location.update({
      where: { id },
      data: { isActive: false },
    });

    await createAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      tableName: "locations",
      recordId: updated.id,
      oldValue,
      newValue: updated,
    });

    revalidatePath("/master-data/locations");

    return {
      success: true,
      message: "Lokasi berhasil dinonaktifkan.",
      data: updated,
    };
  } catch (error) {
    return { success: false, message: getActionErrorMessage(error) };
  }
}
