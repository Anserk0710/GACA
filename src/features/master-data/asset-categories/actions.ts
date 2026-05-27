"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/prisma/db";
import { assertPermission } from "@/lib/auth/assert-permission";
import { createAuditLog } from "@/features/audit/create-audit-log";
import { assetCategorySchema, type AssetCategoryInput, } from "./schemas";
import { getActionErrorMessage, getPagination, getSafeOrderBy, } from "@/features/master-data/shared/utils";
import type { ActionResult } from "@/types/action-result";
import type { DataGridQuery, DataGridResult } from "@/types/datagrid";

export type AssetCategoryRow = {
    id: string;
    categoryCode: string;
    name: string;
    description: string | null;
    isActive: boolean;
};

const assetCategoryPath = "/master-data/asset-categories";
const allowedOrderFields = ["categoryCode", "name", "isActive"];

const assetCategorySelect = {
    id: true,
    categoryCode: true,
    name: true,
    description: true,
    isActive: true,
} satisfies Prisma.AssetCategorySelect;

export async function getAssetCategories(
    query: DataGridQuery,
): Promise<DataGridResult<AssetCategoryRow>> {
    await assertPermission("master_data_view");

    const parsed = getPagination(query);
    const where: Prisma.AssetCategoryWhereInput = {
        OR: parsed.search
            ? [
                {
                    categoryCode: {
                        contains : parsed.search,
                        mode: "insensitive" as const,
                    },
                },
                { name: { contains: parsed.search, mode: "insensitive" as const} },
                {
                    description: {
                        contains: parsed.search,
                        mode: "insensitive" as const,
                    },
                },
            ]
        : undefined,
    };

    const [rows, total] = await Promise.all([
        db.assetCategory.findMany({
            where,
            skip: parsed.skip,
            take: parsed.take,
            orderBy: getSafeOrderBy(
                parsed.orderBy,
                parsed.order,
                allowedOrderFields,
                "categoryCode",
            ),
            select: assetCategorySelect,
        }),
        db.assetCategory.count({ where }),
    ]);

    return { rows, total };
}

export async function createAssetCategory(
    input: AssetCategoryInput,
): Promise<ActionResult> {
    try {
        const session = await assertPermission("master_data_manage");;
        const parsed = assetCategorySchema.parse(input);

        const created = await db.assetCategory.create({
            data: {
                ...parsed,
                isActive: true,
            },
        });

        await createAuditLog({
            userId: session.user.id,
            action: "CREATE",
            tableName: "asset_categories",
            recordId: created.id,
            newValue: created,
        });

        revalidatePath(assetCategoryPath);

        return {
            success: true,
            message: "Kategori asset berhasil dibuat.",
            data: created,
        };
    } catch (error) {
        return {
            success: false,
            message: getActionErrorMessage(error),
        };
    }
}

export async function updateAssetCategory(
    id: string,
    input: AssetCategoryInput,
): Promise<ActionResult> {
    try {
        const session = await assertPermission("master_data_manage");
        const parsed = assetCategorySchema.parse(input);

        const oldValue =  await db.assetCategory.findUniqueOrThrow({
            where: { id },
        });

        const updated = await db.assetCategory.update({
            where: { id },
            data: parsed,
        });

        await createAuditLog({
            userId: session.user.id,
            action: "UPDATE",
            tableName: "asset_categories",
            recordId: updated.id,
            oldValue,
            newValue: updated,
        });

        revalidatePath(assetCategoryPath);

        return {
            success: true,
            message: "Kategori Asset Berhasil diperbarui.",
            data: updated,
        };
    } catch (error) {
        return {
            success: false,
            message: getActionErrorMessage(error),
        };
    }
}

export async function deactivateAssetCategory(
    id: string,
): Promise<ActionResult> {
    try {
        const session = await assertPermission("master_data_manage");

        const oldValue = await db.assetCategory.findUniqueOrThrow({
            where: { id },
        });

        const updated = await db.assetCategory.update({
            where: { id },
            data: { isActive: false},
        });

        await createAuditLog({
            userId: session.user.id,
            action: "UPDATE",
            tableName: "asset_categories",
            recordId: updated.id,
            oldValue,
            newValue: updated,
        });

        revalidatePath(assetCategoryPath);

        return {
            success: true,
            message: "Kategori Asset Berhasil Dinonaktifkan.",
            data: updated,
        };
    } catch (error) {
        return {
            success: false,
            message: getActionErrorMessage(error),
        };
    }
}