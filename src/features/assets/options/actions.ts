"use server";

import { db } from "@/lib/prisma/db";
import { assertPermission } from "@/lib/auth/assert-permission";
import type { SelectOption } from "@/types/datagrid";

export type AssetSelectOption = SelectOption & {
    branchId?: string;
    categoryId?: string;
};

export type AssetFormOptions = {
    branches: SelectOption[];
    departments: AssetSelectOption[];
    locations: AssetSelectOption[];
    employees: AssetSelectOption[];
    categories: SelectOption[];
    types: AssetSelectOption[];
};

export async function getAssetFormOptions(): Promise<AssetFormOptions> {
    await assertPermission("assets_view_all");

    const [branches, departments, locations, employees, categories, types] =
        await Promise.all([
            db.branch.findMany({
                where: { isActive: true },
                orderBy: { branchCode: "asc" },
                select: {
                    id: true,
                    branchCode: true,
                    name: true,
                },
            }),
            db.department.findMany({
                where: { isActive: true },
                orderBy: [{ branch: { branchCode: "asc" } }, { departmentCode: "asc" }],
                select: {
                    id: true,
                    departmentCode: true,
                    name: true,
                    branchId: true,
                    branch: {
                        select: { branchCode: true, }
                    },
                },
            }),
            db.location.findMany({
                where: { isActive: true },
                orderBy: [{ branch: { branchCode: "asc" } }, { locationCode: "asc" }],
                select: {
                    id: true,
                    locationCode: true,
                    name: true,
                    branchId: true,
                    branch: {
                        select: { branchCode: true, }
                    },
                },
            }),
            db.employee.findMany({
                where: { isActive: true },
                orderBy: [{ branch: { branchCode: "asc" } }, { name: "asc" }],
                select: {
                    id: true,
                    employeeNumber: true,
                    name: true,
                    branchId: true,
                    branch:  {
                        select: { branchCode: true, },
                    },
                },
            }),
            db.assetCategory.findMany({
                where: { isActive: true },
                orderBy: { categoryCode: "asc" },
                select: {
                    id: true,
                    categoryCode: true,
                    name: true,
                },
            }),
            db.assetType.findMany({
                where: { isActive: true },
                orderBy: [{ category: { categoryCode: "asc"} }, { typeCode: "asc" }],
                select: {
                    id: true,
                    typeCode: true,
                    name: true,
                    categoryId: true,
                    category: {
                        select: {
                            categoryCode: true,
                        },
                    },
                },
            }),
        ]);
    
        return {
            branches: branches.map((branch) => ({
                value: branch.id,
                label: `${branch.branchCode} - ${branch.name}`,
            })),
            departments: departments.map((department) => ({
                value: department.id,
                label: `${department.departmentCode} - ${department.name}`,
                branchId: department.branchId,
            })),
            locations: locations.map((location) => ({
                value: location.id,
                label: `${location.locationCode} - ${location.name}`,
                branchId: location.branchId,
            })),
            employees: employees.map((employee) => ({
                value: employee.id,
                label: employee.employeeNumber ? `${employee.employeeNumber} - ${employee.name}` : employee.name,
                branchId: employee.branchId,
            })),
            categories: categories.map((category) => ({
                value: category.id,
                label: `${category.categoryCode} - ${category.name}`,
            })),
            types: types.map((type) => ({
                value: type.id,
                label: `${type.typeCode} - ${type.name}`,
                categoryId: type.categoryId,
            })),
        };
}