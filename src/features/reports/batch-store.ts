import { getRequestContext } from "@/features/audit/create-audit-log";
import { createHash, randomUUID } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import type { AssetFormData } from "@/features/assets/schemas";
import {
  getAssetData,
  getPurchaseData,
  hasPurchaseData,
} from "@/features/assets/save-asset";
import type { Catalog, Kind } from "./masters";
import { masterCodes as codeFields, type ImportRow } from "./excel";

export type Values = ImportRow["values"];
const stamp = { select: { id: true, updatedAt: true } };
const related = { ...stamp, orderBy: { id: "asc" } } as const;
export const include = {
  purchase: true,
  qrCode: stamp,
  aparDetail: { select: { ...stamp.select, inspections: related } },
  vehicleDetail: { select: { ...stamp.select, services: related } },
  photos: related,
  documents: related,
  transfers: related,
  incidents: related,
  maintenanceRecords: related,
  _count: { select: { movements: true } },
} satisfies Prisma.AssetInclude;
export type Existing = Prisma.AssetGetPayload<{ include: typeof include }>;

export function version(a: Existing) {
  return createHash("sha256").update(JSON.stringify(a)).digest("hex");
}

export function form(a: Existing): AssetFormData {
  const p = a.purchase;
  return {
    name: a.name,
    brand: a.brand,
    model: a.model,
    serialNumber: a.serialNumber,
    quantity: a.quantity,
    description: a.description,
    status: a.status,
    condition: a.condition,
    currentBranchId: a.currentBranchId,
    currentDepartmentId: a.currentDepartmentId,
    currentLocationId: a.currentLocationId,
    currentPicEmployeeId: a.currentPicEmployeeId,
    categoryId: a.categoryId,
    typeId: a.typeId,
    purchaseDate: p?.purchaseDate?.toISOString() ?? null,
    purchasePrice: p?.purchasePrice?.toString() ?? null,
    depreciationRate: p?.depreciationRate?.toString() ?? null,
    currency: p?.currency ?? "IDR",
    supplierName: p?.supplierName ?? null,
    invoiceNumber: p?.invoiceNumber ?? null,
    purchaseNotes: p?.notes ?? null,
    warrantyStartDate: p?.warrantyStartDate?.toISOString() ?? null,
    warrantyEndDate: p?.warrantyEndDate?.toISOString() ?? null,
  };
}

export function valuesOf(
  data: AssetFormData,
  catalog: Catalog,
  assetCode?: string,
): Values {
  const ids = {
    branch: data.currentBranchId,
    category: data.categoryId,
    type: data.typeId,
    location: data.currentLocationId,
    department: data.currentDepartmentId,
    pic: data.currentPicEmployeeId,
  };
  const values: Values = { assetCode };
  for (const kind of Object.keys(ids) as Kind[]) {
    const entry = catalog[kind].find((e) => e.id === ids[kind]);
    if (entry) {
      values[kind] = entry.name;
      values[codeFields[kind]] = entry.code ?? undefined;
    }
  }
  for (const key of [
    "name",
    "brand",
    "model",
    "description",
    "serialNumber",
    "quantity",
    "status",
    "condition",
    "purchasePrice",
    "depreciationRate",
    "supplierName",
    "invoiceNumber",
    "purchaseNotes",
  ] as const) {
    if (data[key] != null) values[key] = String(data[key]);
  }
  for (const key of [
    "purchaseDate",
    "warrantyStartDate",
    "warrantyEndDate",
  ] as const)
    values[key] = data[key]?.slice(0, 10);
  if (hasPurchaseData(data)) values.currency = data.currency;
  return values;
}

export type Result = {
  line: number;
  state: "Valid" | "Gagal" | "Berhasil" | "Dilewati";
  message: string;
  assetCode?: string;
  target?: string;
  before?: Values;
  after?: Values;
  move?: boolean;
  financial?: boolean;
  masters?: string;
};
export type Change = {
  old?: Existing;
  id: string;
  data: AssetFormData;
  result: Result;
};
export type RecordData = {
  result: Result;
  values?: Values;
  original?: AssetFormData;
  version?: string;
  reason?: string;
};

// Only fixed server-side column names enter SQL. Bind every spreadsheet value.
async function updateMany(
  tx: Prisma.TransactionClient,
  table: "Asset" | "AssetPurchase",
  rows: { id: string; [key: string]: unknown }[],
) {
  for (let i = 0; i < rows.length; i += 100) {
    const part = rows.slice(i, i + 100);
    const assignments = Object.keys(part[0])
      .filter((k) => k !== "id")
      .map((k) => {
        const field = Prisma.raw("`" + k + "`");
        const cases = part.map(
          (row) => Prisma.sql`WHEN ${row.id} THEN ${row[k]}`,
        );
        return Prisma.sql`${field}=CASE id ${Prisma.join(cases, " ")} END`;
      });
    await tx.$executeRaw`UPDATE ${Prisma.raw(table)} SET ${Prisma.join(assignments)} WHERE id IN (${Prisma.join(part.map((r) => r.id))})`;
  }
}

export async function persist(
  tx: Prisma.TransactionClient,
  changes: Change[],
  records: RecordData[],
  userId: string,
  moduleName: string,
  fileName: string,
  reason: string,
) {
  const batchId = randomUUID();
  const time = new Date(
    Math.max(
      Date.now(),
      ...changes.map((c) => (c.old?.updatedAt.getTime() ?? 0) + 1),
    ),
  );
  const created: Prisma.AssetCreateManyInput[] = [];
  const updated = [];
  const purchases: Prisma.AssetPurchaseCreateManyInput[] = [];
  const revised = [];
  const remove: string[] = [];
  const movements: Prisma.AssetMovementCreateManyInput[] = [];
  for (const { old, id, data, result: r } of changes) {
    const fields = { ...getAssetData(data), updatedAt: time };
    if (old) updated.push({ id, ...fields });
    else created.push({ id, assetCode: r.assetCode!, ...fields });
    if (hasPurchaseData(data)) {
      const purchase = { ...getPurchaseData(data), updatedAt: time };
      if (old?.purchase) revised.push({ id: old.purchase.id, ...purchase });
      else purchases.push({ assetId: id, ...purchase });
    } else if (old?.purchase) remove.push(id);
    const moved =
      old &&
      (old.currentBranchId !== data.currentBranchId ||
        old.currentLocationId !== data.currentLocationId ||
        old.currentDepartmentId !== data.currentDepartmentId ||
        old.currentPicEmployeeId !== data.currentPicEmployeeId);
    if (
      !old ||
      moved ||
      old.status !== data.status ||
      old.condition !== data.condition
    )
      movements.push({
        assetId: id,
        changedByUserId: userId,
        movementType: !old
          ? "CREATED"
          : r.move
            ? "TRANSFERRED"
            : moved
              ? "ASSIGNED"
              : "CONDITION_CHANGED",
        fromBranchName: r.before?.branch,
        toBranchName: r.after?.branch,
        fromDepartmentName: r.before?.department,
        toDepartmentName: r.after?.department,
        fromLocationName: r.before?.location,
        toLocationName: r.after?.location,
        fromPicName: r.before?.pic,
        toPicName: r.after?.pic,
        notes: reason || moduleName,
      });
    r.state = "Berhasil";
  }
  await tx.asset.createMany({ data: created });
  await updateMany(tx, "Asset", updated);
  await tx.assetPurchase.createMany({ data: purchases });
  await updateMany(tx, "AssetPurchase", revised);
  if (remove.length)
    await tx.assetPurchase.deleteMany({ where: { assetId: { in: remove } } });
  await tx.assetMovement.createMany({ data: movements });
  const saved = await tx.asset.findMany({
    where: { id: { in: changes.map((c) => c.id) } },
    include,
  });
  const versions = new Map(saved.map((a) => [a.id, version(a)]));
  const byLine = new Map(changes.map((c) => [c.result.line, c]));
  await tx.importBatch.create({
    data: {
      id: batchId,
      moduleName,
      fileName,
      createdAt: new Date(),
      createdByUserId: userId,
      totalRows: records.length,
      successRows: changes.length,
      failedRows: records.filter((r) => r.result.state === "Gagal").length,
    },
  });
  await tx.importBatchRow.createMany({
    data: records.map((record) => {
      const r = record.result;
      const change = byLine.get(r.line);
      const rawData = {
        ...record,
        reason,
        original: change?.old && form(change.old),
        version: change && versions.get(change.id),
      };
      return {
        batchId,
        rowNumber: r.line,
        status:
          r.state === "Berhasil"
            ? "SUCCESS"
            : r.state === "Gagal"
              ? "FAILED"
              : "SKIPPED",
        errorMessage: r.state === "Gagal" ? r.message.slice(0, 191) : null,
        rawData: JSON.parse(JSON.stringify(rawData)),
      };
    }),
  });
  const context = await getRequestContext();
  await tx.auditLog.createMany({
    data: changes.map(({ id, result: r }) => ({
      action: moduleName === "assets:rollback" ? "UPDATE" : "IMPORT",
      ...context,
      userId,
      tableName: "assets",
      recordId: id,
      oldValue: r.before,
      newValue: { ...r.after, batchId, reason, moduleName },
    })),
  });
  return batchId;
}
