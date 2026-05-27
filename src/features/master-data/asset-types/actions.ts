"use server";

import { revalidatePath } from "next/cache";

import { Prisma } from "@/generated/prisma/client";
import { assertPermission } from "@/lib/auth/assert-permission";
import { db } from "@/lib/prisma/db";
import { createAuditLog } from "@/features/audit/create-audit-log";
import { assetTypeSchema, type AssetTypeInput } from "@/features/master-data/asset-types/schemas";
import { getActionErrorMessage, getPagination, getSafeOrderBy } from "@/features/master-data/shared/utils";
import type { ActionResult } from "@/types/action-result";
import type { DataGridQuery, DataGridResult } from "@/types/datagrid";

export type AssetTypeRow = {
  id: string;
  categoryId: string;
  categoryCode: string;
  categoryName: string;
  typeCode: string;
  name: string;
  description: string | null;
  isActive: boolean;
};

const assetTypePath = "/master-data/asset-types";
const allowedOrderFields = ["typeCode", "name", "isActive"] as const;

const assetTypeSelect = {
  id: true,
  categoryId: true,
  typeCode: true,
  name: true,
  description: true,
  isActive: true,
  category: { select: { categoryCode: true, name: true } },
} satisfies Prisma.AssetTypeSelect;

type AssetTypePayload = Prisma.AssetTypeGetPayload<{ select: typeof assetTypeSelect }>;

function mapAssetTypeRow(assetType: AssetTypePayload): AssetTypeRow {
  return {
    id: assetType.id,
    categoryId: assetType.categoryId,
    categoryCode: assetType.category.categoryCode,
    categoryName: assetType.category.name,
    typeCode: assetType.typeCode,
    name: assetType.name,
    description: assetType.description,
    isActive: assetType.isActive,
  };
}

export async function getAssetTypes(query: DataGridQuery): Promise<DataGridResult<AssetTypeRow>> {
  await assertPermission("master_data_view");
  const parsed = getPagination(query);

  const where: Prisma.AssetTypeWhereInput = {
    OR: parsed.search
      ? [
          { typeCode: { contains: parsed.search, mode: "insensitive" } },
          { name: { contains: parsed.search, mode: "insensitive" } },
          { description: { contains: parsed.search, mode: "insensitive" } },
          { category: { categoryCode: { contains: parsed.search, mode: "insensitive" } } },
          { category: { name: { contains: parsed.search, mode: "insensitive" } } },
        ]
      : undefined,
  };

  const [assetTypes, total] = await Promise.all([
    db.assetType.findMany({
      where,
      skip: parsed.skip,
      take: parsed.take,
      orderBy: getSafeOrderBy(parsed.orderBy, parsed.order, allowedOrderFields, "typeCode"),
      select: assetTypeSelect,
    }),
    db.assetType.count({ where }),
  ]);

  return { rows: assetTypes.map(mapAssetTypeRow), total };
}

export async function createAssetType(input: AssetTypeInput): Promise<ActionResult<AssetTypeRow>> {
  try {
    const session = await assertPermission("master_data_manage");
    const parsed = assetTypeSchema.parse(input);

    const category = await db.assetCategory.findFirst({
      where: { id: parsed.categoryId, isActive: true },
      select: { id: true },
    });

    if (!category) throw new Error("CATEGORY_NOT_FOUND");

    const created = await db.assetType.create({
      data: { ...parsed, isActive: true },
      select: assetTypeSelect,
    });
    const row = mapAssetTypeRow(created);

    await createAuditLog({ userId: session.user.id, action: "CREATE", tableName: "asset_types", recordId: row.id, newValue: row });

    revalidatePath(assetTypePath);
    return { success: true, message: "Type asset berhasil dibuat.", data: row };
  } catch (error) {
    return { success: false, message: getActionErrorMessage(error) };
  }
}

export async function updateAssetType(id: string, input: AssetTypeInput): Promise<ActionResult<AssetTypeRow>> {
  try {
    const session = await assertPermission("master_data_manage");
    const parsed = assetTypeSchema.parse(input);

    const category = await db.assetCategory.findFirst({
      where: { id: parsed.categoryId, isActive: true },
      select: { id: true },
    });

    if (!category) throw new Error("CATEGORY_NOT_FOUND");

    const oldValue = await db.assetType.findUniqueOrThrow({ where: { id } });
    const updated = await db.assetType.update({ where: { id }, data: parsed, select: assetTypeSelect });
    const row = mapAssetTypeRow(updated);

    await createAuditLog({ userId: session.user.id, action: "UPDATE", tableName: "asset_types", recordId: row.id, oldValue, newValue: row });

    revalidatePath(assetTypePath);
    return { success: true, message: "Type asset berhasil diperbarui.", data: row };
  } catch (error) {
    return { success: false, message: getActionErrorMessage(error) };
  }
}

export async function deactivateAssetType(id: string): Promise<ActionResult<AssetTypeRow>> {
  try {
    const session = await assertPermission("master_data_manage");
    const oldValue = await db.assetType.findUniqueOrThrow({ where: { id } });

    const updated = await db.assetType.update({ where: { id }, data: { isActive: false }, select: assetTypeSelect });
    const row = mapAssetTypeRow(updated);

    await createAuditLog({ userId: session.user.id, action: "UPDATE", tableName: "asset_types", recordId: row.id, oldValue, newValue: row });

    revalidatePath(assetTypePath);
    return { success: true, message: "Type asset berhasil dinonaktifkan.", data: row };
  } catch (error) {
    return { success: false, message: getActionErrorMessage(error) };
  }
}