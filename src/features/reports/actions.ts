"use server";

import {
  formatAssetCondition,
  formatAssetStatus,
} from "@/features/assets/utils/asset-labels";
import { valuation } from "@/features/assets/valuation";
import { db } from "@/lib/prisma/db";
import { createAuditLog } from "@/features/audit/create-audit-log";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { assertPermission } from "@/lib/auth/assert-permission";
import { processRows, rollbackBatch } from "./import-assets";
import { loadCatalog, RowError } from "./masters";
import {
  form,
  include,
  valuesOf,
  version,
  type RecordData,
} from "./batch-store";
import { limit, type ImportRow, type BatchOptions } from "./excel";
import {
  assetListQuerySchema,
  type AssetListQueryInput,
} from "@/features/assets/schemas";
import { assetFilter } from "@/features/assets/filter";

function refreshAssets() {
  for (const path of [
    "/reports/assets",
    "/assets",
    "/dashboard",
    "/assets/batches",
    "/apar",
  ])
    revalidatePath(path);
}

export async function importAssets(rows: ImportRow[], options: BatchOptions) {
  const { user } = await assertPermission("assets_view_all");
  const result = await processRows(rows, options, user);
  if (result.batchId) refreshAssets();
  return result;
}

export async function matchOptions() {
  await assertPermission("master_data_view");
  return loadCatalog();
}

export async function templateRows(
  source: { ids: string[] } | { filter: AssetListQueryInput },
  edit = false,
) {
  const { user } = await assertPermission(
    z.boolean().parse(edit) ? "assets_update_table" : "assets_export_template",
  );
  const where =
    "ids" in source
      ? {
          id: {
            in: z.array(z.string().min(1)).min(1).max(limit).parse(source.ids),
          },
        }
      : assetFilter(assetListQuerySchema.parse(source.filter));
  const [rows, catalog] = await Promise.all([
    db.asset.findMany({
      where,
      include,
      orderBy: { assetCode: "asc" },
      take: limit + 1,
    }),
    loadCatalog(),
  ]);
  if (rows.length > limit)
    return {
      error: "Lebih dari 1.000 aset. Persempit filter terlebih dahulu.",
    };
  if (!rows.length) return { error: "Tidak ada aset untuk diproses." };
  if (!edit)
    await createAuditLog({
      userId: user.id,
      action: "EXPORT",
      tableName: "assets",
      newValue: { format: "Template Excel", count: rows.length },
    });
  return {
    rows: rows.map((a, i) => ({
      line: i + 2,
      values: valuesOf(form(a), catalog, a.assetCode),
      target: version(a),
    })),
  };
}

export async function batchHistory(page: number) {
  await assertPermission("assets_batch_history");
  const where = { moduleName: { startsWith: "assets:" } };
  const [rows, total] = await Promise.all([
    db.importBatch.findMany({
      where,
      include: { createdByUser: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      skip: (z.int().min(1).parse(page) - 1) * 20,
      take: 20,
    }),
    db.importBatch.count({ where }),
  ]);
  const reversed = await db.importBatch.findMany({
    where: {
      moduleName: "assets:rollback",
      fileName: { in: rows.map((r) => r.id) },
    },
    select: { fileName: true },
  });
  return {
    total,
    rows: rows.map((r) => ({
      ...r,
      reversed: reversed.some((b) => b.fileName === r.id),
    })),
  };
}

export async function batchDetails(id: string) {
  await assertPermission("assets_batch_history");
  const rows = await db.importBatchRow.findMany({
    where: {
      batchId: z.string().min(1).parse(id),
      batch: { moduleName: { startsWith: "assets:" } },
    },
    orderBy: { rowNumber: "asc" },
    select: { rawData: true },
  });
  return rows.map((row) => {
    const { result, reason, values } = row.rawData as RecordData;
    return { result, reason, values };
  });
}

export async function undoBatch(id: string, reason: string) {
  const { user } = await assertPermission("assets_rollback");
  try {
    const result = await rollbackBatch(
      z.string().min(1).parse(id),
      reason,
      user,
    );
    refreshAssets();
    return { results: result.results, id: result.batchId };
  } catch (e) {
    if (e instanceof RowError) return { error: e.message };
    throw e;
  }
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
      quantity: true,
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
        select: {
          purchaseDate: true,
          purchasePrice: true,
          depreciationRate: true,
          currency: true,
        },
      },
    },
  });
  return assets.map(
    ({
      id,
      assetCode,
      name,
      serialNumber,
      quantity,
      category,
      type,
      currentBranch: b,
      currentDepartment: d,
      currentLocation: l,
      currentPicEmployee: p,
      purchase,
      status,
      condition,
    }) => {
      const unitPrice = purchase?.purchasePrice?.toFixed(2) ?? "";
      const rate = purchase?.depreciationRate?.toString() ?? "";
      const date = purchase?.purchaseDate?.toISOString().slice(0, 10) ?? "";
      const values = valuation(quantity, unitPrice, rate, date);
      return {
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
        date,
        quantity: String(quantity),
        unitPrice,
        rate,
        price: values?.total ?? "",
        book: values?.book ?? "",
        currency: purchase?.currency ?? "",
        status: formatAssetStatus(status),
        condition: formatAssetCondition(condition),
      };
    },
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
