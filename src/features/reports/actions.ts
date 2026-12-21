"use server";

import {
  formatAssetCondition,
  formatAssetStatus,
} from "@/features/assets/utils/asset-labels";
import { db } from "@/lib/prisma/db";
import { createAuditLog } from "@/features/audit/create-audit-log";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { assertPermission } from "@/lib/auth/assert-permission";
import { processRows } from "./import-assets";
import type { ImportRow } from "./excel";

export async function importAssets(
  rows: (ImportRow & { target?: string })[],
  confirm = false,
) {
  const session = await assertPermission("assets_manage");
  await assertPermission("reports_view");
  z.boolean().parse(confirm);
  const results = await processRows(
    rows,
    confirm ? session.user.id : undefined,
  );
  if (confirm) {
    revalidatePath("/reports/assets");
    revalidatePath("/assets");
    revalidatePath("/dashboard");
  }
  return results;
}

export async function getAssetReport() {
  await assertPermission("reports_view");
  const assets = await db.asset.findMany({
    orderBy: { assetCode: "asc" },
    select: {
      id: true,
      assetCode: true,
      name: true,
      serialNumber: true,
      status: true,
      condition: true,
      category: { select: { name: true, categoryCode: true } },
      type: { select: { name: true, typeCode: true } },
      currentBranch: { select: { name: true, branchCode: true } },
      currentDepartment: { select: { name: true, departmentCode: true } },
      currentLocation: { select: { name: true, locationCode: true } },
      currentPicEmployee: {
        select: { id: true, name: true, employeeNumber: true },
      },
      purchase: {
        select: { purchaseDate: true, purchasePrice: true, currency: true },
      },
    },
  });
  return assets.map(
    ({
      id,
      assetCode,
      name,
      serialNumber,
      category,
      type,
      currentBranch: b,
      currentDepartment: d,
      currentLocation: l,
      currentPicEmployee: p,
      purchase,
      status,
      condition,
    }) => ({
      id,
      assetCode,
      name,
      serialNumber: serialNumber ?? "",
      category: category.categoryCode + " · " + category.name,
      type: category.categoryCode + "/" + type.typeCode + " · " + type.name,
      branch: b.branchCode + " · " + b.name,
      department: d
        ? b.branchCode + "/" + d.departmentCode + " · " + d.name
        : "",
      location: l ? b.branchCode + "/" + l.locationCode + " · " + l.name : "",
      pic: p
        ? (p.employeeNumber || b.branchCode + "-" + p.id.slice(-8)) +
          " · " +
          p.name
        : "",
      date: purchase?.purchaseDate?.toISOString().slice(0, 10) ?? "",
      price: purchase?.purchasePrice?.toFixed(2) ?? "",
      currency: purchase?.currency ?? "",
      status: formatAssetStatus(status),
      condition: formatAssetCondition(condition),
    }),
  );
}

export async function logExport(
  format: string,
  count: number,
  source?: "APAR",
) {
  const session = await assertPermission("reports_view");
  const newValue = z
    .object({
      format: z.enum(["PDF", "Excel", "Print"]),
      count: z.number().int().positive(),
    })
    .parse({ format, count });
  await createAuditLog({
    userId: session.user.id,
    action: "EXPORT",
    tableName: source === "APAR" ? "AparDetail" : "assets",
    newValue,
  });
}
