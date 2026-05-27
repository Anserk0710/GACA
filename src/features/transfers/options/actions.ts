"use server";

import { db } from "@/lib/prisma/db";
import { assertPermission } from "@/lib/auth/assert-permission";
import type { SelectOption } from "@/types/datagrid";

export type TransferAssetOption = SelectOption & {
  assetCode: string;
  assetName: string;
  status: string;
  condition: string;
  currentBranchId: string;
  currentBranchName: string;
  currentDepartmentId: string | null;
  currentDepartmentName: string | null;
  currentLocationId: string | null;
  currentLocationName: string | null;
  currentPicEmployeeId: string | null;
  currentPicName: string | null;
};

export type TransferSelectOption = SelectOption & {
  branchId?: string;
};

export type TransferFormOptions = {
  assets: TransferAssetOption[];
  branches: SelectOption[];
  departments: TransferSelectOption[];
  locations: TransferSelectOption[];
  employees: TransferSelectOption[];
};

export async function getTransferFormOptions(): Promise<TransferFormOptions> {
  await assertPermission("transfers_create");

  const [assets, branches, departments, locations, employees] =
    await Promise.all([
      db.asset.findMany({
        where: {
          status: {
            in: ["AVAILABLE", "IN_USE"],
          },
        },
        orderBy: {
          assetCode: "asc",
        },
        select: {
          id: true,
          assetCode: true,
          name: true,
          status: true,
          condition: true,
          currentBranchId: true,
          currentDepartmentId: true,
          currentLocationId: true,
          currentPicEmployeeId: true,
          currentBranch: {
            select: {
              name: true,
              branchCode: true,
            },
          },
          currentDepartment: {
            select: {
              name: true,
              departmentCode: true,
            },
          },
          currentLocation: {
            select: {
              name: true,
              locationCode: true,
            },
          },
          currentPicEmployee: {
            select: {
              name: true,
              employeeNumber: true,
            },
          },
        },
      }),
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
            select: {
              branchCode: true,
            },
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
            select: {
              branchCode: true,
            },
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
          branch: {
            select: {
              branchCode: true,
            },
          },
        },
      }),
    ]);

  return {
    assets: assets.map((asset) => ({
      value: asset.id,
      label: `${asset.assetCode} - ${asset.name}`,
      assetCode: asset.assetCode,
      assetName: asset.name,
      status: asset.status,
      condition: asset.condition,
      currentBranchId: asset.currentBranchId,
      currentBranchName: `${asset.currentBranch.branchCode} - ${asset.currentBranch.name}`,
      currentDepartmentId: asset.currentDepartmentId,
      currentDepartmentName: asset.currentDepartment
        ? `${asset.currentDepartment.departmentCode} - ${asset.currentDepartment.name}`
        : null,
      currentLocationId: asset.currentLocationId,
      currentLocationName: asset.currentLocation
        ? `${asset.currentLocation.locationCode} - ${asset.currentLocation.name}`
        : null,
      currentPicEmployeeId: asset.currentPicEmployeeId,
      currentPicName: asset.currentPicEmployee
        ? `${asset.currentPicEmployee.employeeNumber ?? "-"} - ${asset.currentPicEmployee.name}`
        : null,
    })),
    branches: branches.map((branch) => ({
      value: branch.id,
      label: `${branch.branchCode} - ${branch.name}`,
    })),
    departments: departments.map((department) => ({
      value: department.id,
      branchId: department.branchId,
      label: `${department.branch.branchCode} - ${department.departmentCode} - ${department.name}`,
    })),
    locations: locations.map((location) => ({
      value: location.id,
      branchId: location.branchId,
      label: `${location.branch.branchCode} - ${location.locationCode} - ${location.name}`,
    })),
    employees: employees.map((employee) => ({
      value: employee.id,
      branchId: employee.branchId,
      label: `${employee.branch.branchCode} - ${employee.employeeNumber ?? "-"} - ${employee.name}`,
    })),
  };
}