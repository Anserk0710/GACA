"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { assertPermission } from "@/lib/auth/assert-permission";
import { db } from "@/lib/prisma/db";
import { createAuditLog } from "@/features/audit/create-audit-log";
import { getActionErrorMessage } from "@/features/master-data/shared/utils";
import { retryAssetCode, saveAsset } from "@/features/assets/save-asset";
import { assetDefaults, assetFormSchema } from "@/features/assets/schemas";
import { aparScope } from "./data";
import {
  dateText,
  detailSchema,
  hasIssue,
  inspectionSchema,
  nextMonth,
} from "./model";
import type { ActionResult } from "@/types/action-result";

function done(id: string, message: string): ActionResult<string> {
  revalidatePath("/apar");
  revalidatePath("/apar/" + id);
  return { success: true, data: id, message };
}
function fail(error: unknown): ActionResult<string> {
  return {
    success: false,
    message:
      error instanceof z.ZodError
        ? error.issues[0].message
        : getActionErrorMessage(error),
  };
}
export async function saveApar(input: unknown) {
  try {
    const { user } = await assertPermission("assets_manage");
    const {
      assetId,
      updatedAt,
      mediaType,
      capacity,
      placement,
      expiryDate,
      nextInspectionDate,
      ...fields
    } = detailSchema.parse(input);
    const save = () => db.$transaction(async (tx) => {
      let id = assetId;
      if (!id) {
        const type = await tx.assetType.findFirst({
          where: {
            typeCode: "TABC",
            category: { categoryCode: "APR", isActive: true },
            isActive: true,
          },
          select: { id: true, categoryId: true },
        });
        if (!type) throw new Error("TYPE_NOT_FOUND");
        const data = assetFormSchema.parse({
          ...assetDefaults,
          ...fields,
          categoryId: type.categoryId,
          typeId: type.id,
        });
        id = (await saveAsset(tx, data, user.id)).id;
      }
      if (assetId && !updatedAt) {
        // Serialize registration with an asset changing category.
        await tx.$queryRaw`SELECT id FROM Asset WHERE id = ${assetId} FOR UPDATE`;
      }
      const asset = await tx.asset.findFirst({
        where: { id, ...aparScope(user) },
        select: { id: true, aparDetail: true },
      });
      if (!asset) throw new Error("ASSET_NOT_FOUND");
      if (asset.aparDetail?.updatedAt.toISOString() !== updatedAt)
        throw new Error("STALE_EDIT");
      if (nextInspectionDate < dateText(asset.aparDetail?.lastInspectionDate))
        throw new Error("INVALID_APAR_SCHEDULE");
      const data = {
        mediaType,
        capacity,
        placement,
        expiryDate: new Date(expiryDate),
        nextInspectionDate: new Date(nextInspectionDate),
      };
      const detail = updatedAt
        ? await tx.aparDetail.update({
            where: { assetId: id, updatedAt: new Date(updatedAt) },
            data,
          })
        : await tx.aparDetail.create({ data: { ...data, assetId: id } });
      await createAuditLog(
        {
          userId: user.id,
          action: asset.aparDetail ? "UPDATE" : "CREATE",
          tableName: "AparDetail",
          recordId: detail.id,
          oldValue: asset.aparDetail,
          newValue: detail,
        },
        tx,
      );
      return id;
    });
    const saved = assetId ? await save() : await retryAssetCode(save);
    revalidatePath("/assets");
    revalidatePath("/dashboard");
    revalidatePath("/reports/assets");
    return done(saved, "Data APAR tersimpan.");
  } catch (error) {
    return fail(error);
  }
}

export async function inspectApar(input: unknown) {
  try {
    const { user } = await assertPermission("apar_inspect");
    const { assetId, date, signature, ...checks } =
      inspectionSchema.parse(input);
    const inspectionDate = new Date(date),
      nextInspectionDate = new Date(nextMonth(date));
    await db.$transaction(async (tx) => {
      const detail = await tx.aparDetail.findFirst({
        where: { assetId, asset: aparScope(user) },
        select: { id: true },
      });
      if (!detail) throw new Error("ASSET_NOT_FOUND");
      const inspector = await tx.user.findFirst({
        where: { id: user.id, status: "ACTIVE", role: user.role },
        select: { name: true },
      });
      if (!inspector) throw new Error("USER_NOT_FOUND");
      const record = {
        ...checks,
        inspectionDate,
        nextInspectionDate,
        aparDetailId: detail.id,
        inspectorUserId: user.id,
        inspectorName: inspector.name,
        result: hasIssue(checks) ? "Tidak Baik" : "Baik",
      };
      const inspection = await tx.aparInspection.create({
        data: { ...record, signature },
        select: { id: true },
      });
      // A backdated inspection must not move the current schedule backwards.
      await tx.aparDetail.updateMany({
        where: {
          id: detail.id,
          OR: [
            { lastInspectionDate: null },
            { lastInspectionDate: { lte: inspectionDate } },
          ],
        },
        data: { lastInspectionDate: inspectionDate, nextInspectionDate },
      });
      await createAuditLog(
        {
          action: "CREATE",
          userId: user.id,
          tableName: "AparInspection",
          recordId: inspection.id,
          newValue: record,
        },
        tx,
      );
    });
    return done(assetId, "Inspeksi tersimpan.");
  } catch (error) {
    return fail(error);
  }
}
export async function resolveFinding(input: unknown) {
  try {
    const { user } = await assertPermission("assets_manage");
    const { assetId, id, resolution } = z
      .object({
        assetId: z.string().min(1),
        id: z.string().min(1),
        resolution: z
          .string()
          .trim()
          .min(1, "Tuliskan tindakan yang dilakukan.")
          .max(191),
      })
      .parse(input);
    await db.$transaction(async (tx) => {
      const data = { resolution, resolvedAt: new Date() };
      const saved = await tx.aparInspection.updateMany({
        where: {
          id,
          result: "Tidak Baik",
          resolvedAt: null,
          aparDetail: { assetId, asset: aparScope(user) },
        },
        data,
      });
      if (!saved.count) throw new Error("ASSET_NOT_FOUND");
      await createAuditLog(
        {
          action: "UPDATE",
          userId: user.id,
          tableName: "AparInspection",
          recordId: id,
          newValue: data,
        },
        tx,
      );
    });
    return done(assetId, "Tindak lanjut tersimpan.");
  } catch (error) {
    return fail(error);
  }
}
