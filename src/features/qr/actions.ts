"use server";

import { randomBytes } from "crypto";

import { revalidatePath } from "next/cache";

import { auth } from "@/auth";
import { Prisma, type AssetCondition, type AssetStatus } from "@/generated/prisma/client";
import { createAuditLog } from "@/features/audit/create-audit-log";
import { batchAssetIdsSchema } from "@/features/assets/schemas";
import { hasPermission } from "@/features/auth/permissions";
import { extractAssetQrToken } from "@/features/qr/utils";
import { getActionErrorMessage } from "@/features/master-data/shared/utils";
import { assertPermission } from "@/lib/auth/assert-permission";
import { db } from "@/lib/prisma/db";
import {
  getAssetQrLabelUrl,
  getPublicAssetQrUrl,
} from "@/lib/utils/get-app-url";
import type { ActionResult } from "@/types/action-result";

export type AssetQrData = {
  id: string;
  assetId: string;
  assetCode: string;
  assetName: string;
  qrValue: string;
  qrImageUrl: string | null;
  generatedAt: string;
  generatedByName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ResolvedAssetQr = {
  assetId: string;
  assetCode: string;
  assetName: string;
};

export type BatchAssetQrLabel = {
  assetId: string;
  assetCode: string;
  assetName: string;
  departmentName: string | null;
  qrValue: string;
};

export type PublicAssetQrDetail = {
  assetId: string;
  assetCode: string;
  assetName: string;
  categoryCode: string;
  categoryName: string;
  typeCode: string;
  typeName: string;
  branchCode: string;
  branchName: string;
  departmentCode: string | null;
  departmentName: string | null;
  status: AssetStatus;
  condition: AssetCondition;
  canViewInternalDetail: boolean;
};

const assetQrSelect = {
  id: true,
  assetId: true,
  qrValue: true,
  qrImageUrl: true,
  generatedAt: true,
  createdAt: true,
  updatedAt: true,
  generatedByUser: {
    select: {
      name: true,
    },
  },
  asset: {
    select: {
      id: true,
      assetCode: true,
      name: true,
    },
  },
} satisfies Prisma.AssetQrCodeSelect;

function mapAssetQrData(
  qr: Prisma.AssetQrCodeGetPayload<{ select: typeof assetQrSelect }>,
): AssetQrData {
  return {
    id: qr.id,
    assetId: qr.assetId,
    assetCode: qr.asset.assetCode,
    assetName: qr.asset.name,
    qrValue: getAssetQrLabelUrl(qr.qrValue),
    qrImageUrl: qr.qrImageUrl,
    generatedAt: qr.generatedAt.toISOString(),
    generatedByName: qr.generatedByUser?.name ?? null,
    createdAt: qr.createdAt.toISOString(),
    updatedAt: qr.updatedAt.toISOString(),
  };
}

function createSecureToken() {
  return randomBytes(32).toString("base64url");
}

async function createUniqueQrValue(tx: Prisma.TransactionClient) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const token = createSecureToken();
    const qrValue = getPublicAssetQrUrl(token);

    const existing = await tx.assetQrCode.findUnique({
      where: {
        qrValue,
      },
      select: {
        id: true,
      },
    });

    if (!existing) {
      return qrValue;
    }
  }

  throw new Error("QR_INVALID");
}

async function findAssetQrByTokenOrValue(tokenOrQrValue: string) {
  const raw = tokenOrQrValue.trim();
  const token = encodeURIComponent(extractAssetQrToken(raw));
  return db.assetQrCode.findFirst({
    where: {
      OR: [
        { qrValue: raw },
        { qrValue: { endsWith: `/qr/scan/${token}` } },
        { qrValue: { endsWith: `/public/assets/${token}` } },
      ],
    },
    select: {
      asset: {
        select: {
          id: true,
          assetCode: true,
          name: true,
          status: true,
          condition: true,
          category: {
            select: {
              categoryCode: true,
              name: true,
            },
          },
          type: {
            select: {
              typeCode: true,
              name: true,
            },
          },
          currentBranch: {
            select: {
              branchCode: true,
              name: true,
            },
          },
          currentDepartment: {
            select: {
              departmentCode: true,
              name: true,
            },
          },
        },
      },
    },
  });
}

export async function getBatchAssetQrLabels(
  ids: string[],
): Promise<
  ActionResult<{
    labels: BatchAssetQrLabel[];
    missingCount: number;
    generatedCount: number;
  }>
> {
  try {
    const session = await assertPermission("assets_view_all");
    const parsed = batchAssetIdsSchema.parse({ ids });
    const uniqueIds = Array.from(new Set(parsed.ids));
    const canManage = hasPermission(session.user.role, "assets_manage");

    const { labels, missingCount, changed } = await db.$transaction(async (tx) => {
      const assets = await tx.asset.findMany({
        where: { id: { in: uniqueIds } },
        select: {
          id: true,
          assetCode: true,
          name: true,
          currentDepartment: { select: { name: true } },
          qrCode: { select: { id: true, qrValue: true } },
        },
      });

      const byId = new Map(assets.map((asset) => [asset.id, asset]));
      const labels: BatchAssetQrLabel[] = [];
      let missingCount = 0;
      const changed: string[] = [];

      for (const id of uniqueIds) {
        const asset = byId.get(id);
        if (!asset) continue;

        if (asset.qrCode) {
          labels.push({
            assetId: asset.id,
            assetCode: asset.assetCode,
            assetName: asset.name,
            departmentName: asset.currentDepartment?.name ?? null,
            qrValue: getAssetQrLabelUrl(asset.qrCode.qrValue),
          });
          continue;
        }

        if (!canManage) {
          missingCount += 1;
          continue;
        }

        const qrValue = await createUniqueQrValue(tx);
        const created = await tx.assetQrCode.create({
          data: {
            assetId: asset.id,
            qrValue,
            qrImageUrl: null,
            generatedAt: new Date(),
            generatedByUserId: session.user.id,
          },
          select: { id: true, qrValue: true },
        });

        await createAuditLog({
          userId: session.user.id,
          action: "GENERATE_QR",
          tableName: "asset_qr_codes",
          recordId: created.id,
          newValue: created,
        }, tx);

        changed.push(asset.id);

        labels.push({
          assetId: asset.id,
          assetCode: asset.assetCode,
          assetName: asset.name,
          departmentName: asset.currentDepartment?.name ?? null,
          qrValue: created.qrValue,
        });
      }

      return { labels, missingCount, changed };
    });
    for (const id of changed) revalidatePath(`/assets/${id}`);

    return {
      success: true,
      message: `${labels.length} label QR siap dicetak.`,
      data: { labels, missingCount, generatedCount: changed.length },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function getAssetQr(
  assetId: string,
): Promise<ActionResult<AssetQrData | null>> {
  try {
    await assertPermission("assets_view_all");

    const asset = await db.asset.findUnique({
      where: {
        id: assetId,
      },
      select: {
        id: true,
      },
    });

    if (!asset) {
      throw new Error("ASSET_NOT_FOUND");
    }

    const qr = await db.assetQrCode.findUnique({
      where: {
        assetId,
      },
      select: assetQrSelect,
    });

    return {
      success: true,
      message: qr ? "QR Code asset ditemukan." : "QR Code asset belum dibuat.",
      data: qr ? mapAssetQrData(qr) : null,
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function generateAssetQr(assetId: string) {
  return saveQr(assetId, false);
}

export async function regenerateAssetQr(assetId: string) {
  return saveQr(assetId, true);
}

async function saveQr(assetId: string, regenerate: boolean): Promise<ActionResult<AssetQrData>> {
  try {
    const session = await assertPermission("assets_manage");
    const result = await db.$transaction(async (tx) => {
      const asset = await tx.asset.findUnique({
        where: { id: assetId },
        select: { id: true, qrCode: { select: assetQrSelect } },
      });
      if (!asset) throw new Error("ASSET_NOT_FOUND");
      if (asset.qrCode && !regenerate) {
        return { qr: asset.qrCode, message: "QR Code asset sudah tersedia." };
      }
      const data = {
        qrValue: await createUniqueQrValue(tx),
        qrImageUrl: null,
        generatedAt: new Date(),
        generatedByUserId: session.user.id,
      };
      const qr = asset.qrCode
        ? await tx.assetQrCode.update({
            where: { id: asset.qrCode.id, updatedAt: asset.qrCode.updatedAt },
            data, select: assetQrSelect,
          })
        : await tx.assetQrCode.create({
            data: { assetId: asset.id, ...data }, select: assetQrSelect,
          });
      await createAuditLog({
        userId: session.user.id,
        action: "GENERATE_QR",
        tableName: "asset_qr_codes",
        recordId: qr.id,
        oldValue: asset.qrCode ?? undefined,
        newValue: qr,
      }, tx);
      return { qr, message: regenerate ? "QR Code asset berhasil dibuat ulang." : "QR Code asset berhasil dibuat." };
    });
    revalidatePath(`/assets/${assetId}`);
    revalidatePath(`/public/assets/${extractAssetQrToken(result.qr.qrValue)}`);
    return { success: true, message: result.message, data: mapAssetQrData(result.qr) };
  } catch (error) {
    return { success: false, message: getActionErrorMessage(error) };
  }
}

export async function resolveAssetQrToken(
  tokenOrQrValue: string,
): Promise<ActionResult<ResolvedAssetQr>> {
  try {
    await assertPermission("assets_view_all");

    if (!tokenOrQrValue.trim()) {
      throw new Error("QR_TOKEN_REQUIRED");
    }

    const qr = await findAssetQrByTokenOrValue(tokenOrQrValue);

    if (!qr) {
      throw new Error("QR_INVALID");
    }

    return {
      success: true,
      message: "QR Code asset ditemukan.",
      data: {
        assetId: qr.asset.id,
        assetCode: qr.asset.assetCode,
        assetName: qr.asset.name,
      },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function getPublicAssetByQrToken(
  tokenOrQrValue: string,
): Promise<ActionResult<PublicAssetQrDetail>> {
  try {
    if (!tokenOrQrValue.trim()) {
      throw new Error("QR_TOKEN_REQUIRED");
    }

    const qr = await findAssetQrByTokenOrValue(tokenOrQrValue);

    if (!qr) {
      throw new Error("QR_INVALID");
    }

    const session = await auth();

    const canViewInternalDetail = Boolean(
      session?.user && hasPermission(session.user.role, "assets_view_all"),
    );

    return {
      success: true,
      message: "Asset berhasil diverifikasi.",
      data: {
        assetId: qr.asset.id,
        assetCode: qr.asset.assetCode,
        assetName: qr.asset.name,
        categoryCode: qr.asset.category.categoryCode,
        categoryName: qr.asset.category.name,
        typeCode: qr.asset.type.typeCode,
        typeName: qr.asset.type.name,
        branchCode: qr.asset.currentBranch.branchCode,
        branchName: qr.asset.currentBranch.name,
        departmentCode: qr.asset.currentDepartment?.departmentCode ?? null,
        departmentName: qr.asset.currentDepartment?.name ?? null,
        status: qr.asset.status,
        condition: qr.asset.condition,
        canViewInternalDetail,
      },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}