"use server";

import { db } from "@/lib/prisma/db";
import { assertPermission } from "@/lib/auth/assert-permission";
import type { SelectOption } from "@/types/datagrid";

export async function getBranchOptions(): Promise<SelectOption[]> {
    await assertPermission("master_data_view");

    const branches = await db.branch.findMany({
        where: { isActive: true },
        orderBy: { branchCode: "asc" },
        select: {
            id: true,
            branchCode: true,
            name: true,
        },
    });

    return branches.map((branch) => ({
        value: branch.id,
        label: `${branch.branchCode} - ${branch.name}`,
    }));
}

export async function getDepartmentOptions(): Promise<SelectOption[]> {
    await assertPermission("master_data_view");

    const departments = await db.department.findMany({
        where: { isActive: true },
        orderBy: [{ branch: { branchCode: "asc" } }, { departmentCode: "asc"}],
        select: {
            id: true,
            departmentCode: true,
            name: true,
            branch: {
                select: {
                    branchCode: true,
                },
            },
        },
    });

    return departments.map((department) => ({
        value: department.id,
        label: `${department.branch.branchCode} - ${department.departmentCode} - ${department.name}`,
    }));
}

export async function getLocationOptions(): Promise<SelectOption[]> {
    await assertPermission("master_data_view");

    const locations = await db.location.findMany({
        where: { isActive: true },
        orderBy: [{ branch: { branchCode: "asc" } }, { locationCode: "asc"}],
        select: {
            id: true,
            locationCode: true,
            name: true,
            branch: {
                select: {
                    branchCode: true,
                },
            },
        },
    });

    return locations.map((location) => ({
        value: location.id,
        label: `${location.branch.branchCode} - ${location.locationCode} - ${location.name}`,
    }));
}

export async function getAssetCategoryOptions(): Promise<SelectOption[]> {
    await assertPermission("master_data_view");

    const categories = await db.assetCategory.findMany({
        where: { isActive: true},
        orderBy: { categoryCode: "asc"},
        select: {
            id: true,
            categoryCode: true,
            name: true,
        },
    });

    return categories.map((category) => ({
        value: category.id,
        label: `${category.categoryCode} - ${category.name}`,
    }));
}

export async function getUserOptions(): Promise<SelectOption[]> {
    await assertPermission("master_data_view");

    const users = await db.user.findMany({
        where: { status: "ACTIVE"},
        orderBy: { name: "asc"},
        select: {
            id: true,
            name: true,
            email: true,
        },
    });

    return users.map((user) => ({
        value: user.id,
        label: `${user.name} - ${user.email}`,
    }));
}