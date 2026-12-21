import { z } from "zod";
import { createAuditLog } from "@/features/audit/create-audit-log";
import { db } from "@/lib/prisma/db";
import { assetFormSchema } from "@/features/assets/schemas";
import { saveAsset } from "@/features/assets/save-asset";
import { getActionErrorMessage } from "@/features/master-data/shared/utils";
import { columns, keys, limit, type ImportRow } from "./excel";
import {
  loadCatalog,
  resolveMasters,
  RowError,
  suppliedCodes,
} from "./masters";

const batch = z
  .array(
    z.object({
      line: z.number().int().positive(),
      values: z.partialRecord(
        z.enum(keys),
        z
          .string()
          .trim()
          .optional()
          .transform((s) => s || undefined),
      ),
      target: z.string().max(250).optional(),
    }),
  )
  .min(1)
  .max(limit);
export type Result = {
  line: number;
  state: "Valid" | "Duplikat" | "Gagal" | "Berhasil";
  message: string;
  target?: string;
  codes?: ImportRow["values"];
};

export async function processRows(input: ImportRow[], userId?: string) {
  const rows = batch.parse(input);
  const lookup = suppliedCodes(rows);
  const catalog = await loadCatalog();
  const seen = new Map<string, number>();
  const results: Result[] = [];
  for (const { line, values: v, target } of rows) {
    try {
      for (const key of keys)
        if ((v[key]?.length ?? 0) > 191)
          throw new RowError(columns[key] + " maksimal 191 karakter.");
      for (const key of [
        "purchaseDate",
        "warrantyStartDate",
        "warrantyEndDate",
      ] as const) {
        if (
          v[key] &&
          (!z.iso.date().safeParse(v[key]).success || v[key] < "1000-01-01")
        )
          throw new RowError(
            columns[key] + " harus berupa YYYY-MM-DD yang valid.",
          );
      }
      if (v.purchasePrice && !/^\d{1,12}(\.\d{1,2})?$/.test(v.purchasePrice))
        throw new RowError(
          "Harga harus positif atau nol, maksimal 12 digit dan 2 desimal dengan titik.",
        );
      if (v.currency && !/^[a-z]{3}$/i.test(v.currency))
        throw new RowError("Mata uang harus 3 huruf.");
      if (v.status?.toUpperCase() === "IN_TRANSFER")
        throw new RowError("Status tidak tersedia.");
      const serial = v.serialNumber?.toUpperCase();
      const previous = serial ? seen.get(serial) : undefined;
      if (userId && previous)
        throw new RowError(
          "Nomor seri sudah diproses di baris " + previous + ".",
        );
      const old = v.serialNumber
        ? await db.asset.findUnique({
            where: { serialNumber: v.serialNumber },
            include: { purchase: true },
          })
        : null;
      const version = old
        ? old.id + "@" + old.updatedAt.toISOString()
        : undefined;
      if (userId && version !== target)
        throw new RowError(
          "Data berubah sejak pratinjau. Periksa ulang nomor seri.",
        );
      const master = resolveMasters(catalog, v, lookup);
      const { ids } = master;
      const sameBranch = old?.currentBranchId === ids.currentBranchId;
      const purchase = old?.purchase;
      if (
        purchase?.purchasePrice != null &&
        v.currency &&
        v.currency.toUpperCase() !== purchase.currency &&
        !v.purchasePrice
      )
        throw new RowError("Isi harga saat mengubah mata uang.");
      if (!v.name || v.name.length < 2)
        throw new RowError("Nama aset minimal 2 karakter.");
      const parsed = assetFormSchema.parse({
        name: v.name,
        serialNumber: v.serialNumber,
        brand: v.brand ?? old?.brand,
        model: v.model ?? old?.model,
        description: v.description ?? old?.description,
        ...ids,
        currentDepartmentId:
          ids.currentDepartmentId ??
          (sameBranch ? old?.currentDepartmentId : null),
        currentLocationId:
          ids.currentLocationId ?? (sameBranch ? old?.currentLocationId : null),
        currentPicEmployeeId:
          ids.currentPicEmployeeId ??
          (sameBranch ? old?.currentPicEmployeeId : null),
        status: v.status?.toUpperCase() ?? old?.status,
        condition: v.condition?.toUpperCase() ?? old?.condition,
        currency: v.currency ?? purchase?.currency,
        purchasePrice: v.purchasePrice ?? purchase?.purchasePrice?.toString(),
        purchaseDate: v.purchaseDate ?? purchase?.purchaseDate?.toISOString(),
        supplierName: v.supplierName ?? purchase?.supplierName,
        invoiceNumber: v.invoiceNumber ?? purchase?.invoiceNumber,
        purchaseNotes: v.purchaseNotes ?? purchase?.notes,
        warrantyStartDate:
          v.warrantyStartDate ?? purchase?.warrantyStartDate?.toISOString(),
        warrantyEndDate:
          v.warrantyEndDate ?? purchase?.warrantyEndDate?.toISOString(),
      });
      if (
        parsed.warrantyStartDate &&
        parsed.warrantyEndDate &&
        parsed.warrantyStartDate.slice(0, 10) >
          parsed.warrantyEndDate.slice(0, 10)
      )
        throw new RowError("Rentang garansi terbalik.");
      if (!userId) {
        const message = [
          old && "Perbarui " + old.assetCode + " (" + old.name + ")",
          old && !sameBranch && "Cabang berubah, penempatan lama akan dilepas.",
          previous && "Seri sama dengan baris " + previous,
          master.description && "Master baru: " + master.description,
        ]
          .filter(Boolean)
          .join(" · ");
        results.push({
          line,
          state: old || previous ? "Duplikat" : "Valid",
          message: message || "Aset baru",
          target: version,
          codes: master.codes,
        });
      } else {
        const saved = await db.$transaction(async (tx) => {
          await master.save(tx, userId);
          const asset = await saveAsset(
            tx,
            parsed,
            userId,
            old?.id,
            old?.updatedAt,
          );
          await createAuditLog(
            {
              userId,
              action: "IMPORT",
              tableName: "assets",
              recordId: asset.id,
              newValue: { line, assetCode: asset.assetCode },
            },
            tx,
          );
          return asset;
        });
        results.push({ line, state: "Berhasil", message: saved.assetCode });
      }
      master.remember();
      if (serial && !previous) seen.set(serial, line);
    } catch (error) {
      const message =
        error instanceof RowError
          ? error.message
          : error instanceof z.ZodError
            ? error.issues
                .map((i) => i.path.join(".") + " " + i.message)
                .join(", ")
            : getActionErrorMessage(error);
      results.push({ line, state: "Gagal", message });
    }
  }
  return results;
}
