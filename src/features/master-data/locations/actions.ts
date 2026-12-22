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
          { locationCode: { contains: parsed.search } },
          { name: { contains: parsed.search } },
          { floor: { contains: parsed.search } },
          { room: { contains: parsed.search } },
          { branch: { branchCode: { contains: parsed.search } } },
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

export async function createLocation(
  input: LocationInput,
): Promise<ActionResult<LocationRow>> {
  try {
    const session = await assertPermission("master_data_manage");
    const parsed = locationSchema.parse(input);

    const row = await db.$transaction(async (tx) => {
      await tx.branch.findUniqueOrThrow({
        where: { id: parsed.branchId },
      });

      const created = await tx.location.create({
        data: {
          ...parsed,
          isActive: true,
        },
        include: {
          branch: {
            select: {
              branchCode: true,
            },
          },
        },
      });

      const row: LocationRow = {
        id: created.id,
        branchId: created.branchId,
        branchCode: created.branch.branchCode,
        locationCode: created.locationCode,
        name: created.name,
        floor: created.floor,
        room: created.room,
        description: created.description,
        isActive: created.isActive,
      };

      await createAuditLog({
        userId: session.user.id,
        action: "CREATE",
        tableName: "locations",
        recordId: row.id,
        newValue: row,
      }, tx);
      return row;
    });

    revalidatePath("/master-data/locations");
    revalidatePath("/assets/create");

    return {
      success: true,
      message: "Lokasi berhasil dibuat.",
      data: row,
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

    const updated = await db.$transaction(async (tx) => {
      const oldValue = await tx.location.findUniqueOrThrow({
        where: { id },
      });

      const updated = await tx.location.update({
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
      }, tx);
      return updated;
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

    const updated = await db.$transaction(async (tx) => {
      const oldValue = await tx.location.findUniqueOrThrow({
        where: { id },
      });

      const updated = await tx.location.update({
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
      }, tx);
      return updated;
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
