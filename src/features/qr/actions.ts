"use server";

import { randomBytes } from "crypto";

import { revalidatePath } from "next/cache";

import { auth } from "@/auth";
import { Prisma, type AssetCondition, type AssetStatus } from "@/generated/prisma/client";
import { createAuditLog } from "@/features/audit/create-audit-log";
import { hasPermission } from "@/features/auth/permissions";
import { extractAssetQrToken } from "@/features/qr/utils";
import { getActionErrorMessage } from "@/features/master-data/shared/utils";
import { assertPermission } from "@/lib/auth/assert-permission";
import { db } from "@/lib/prisma/db";
import {
  getAssetQrUrl,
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
    qrValue: qr.qrValue,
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

async function createUniqueQrValue() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const token = createSecureToken();
    const qrValue = getPublicAssetQrUrl(token);

    const existing = await db.assetQrCode.findUnique({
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

function buildQrLookupValues(tokenOrQrValue: string) {
  const raw = tokenOrQrValue.trim();
  const token = extractAssetQrToken(raw);

  return {
    raw,
    token,
    oldQrValue: getAssetQrUrl(token),
    publicQrValue: getPublicAssetQrUrl(token),
    oldPathSuffix: `/qr/scan/${encodeURIComponent(token)}`,
    publicPathSuffix: `/public/assets/${encodeURIComponent(token)}`,
  };
}

async function findAssetQrByTokenOrValue(tokenOrQrValue: string) {
  const lookup = buildQrLookupValues(tokenOrQrValue);

  return db.assetQrCode.findFirst({
    where: {
      OR: [
        { qrValue: lookup.raw },
        { qrValue: lookup.oldQrValue },
        { qrValue: lookup.publicQrValue },
        { qrValue: { endsWith: lookup.oldPathSuffix } },
        { qrValue: { endsWith: lookup.publicPathSuffix } },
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

export async function generateAssetQr(
  assetId: string,
): Promise<ActionResult<AssetQrData>> {
  try {
    const session = await assertPermission("assets_manage");

    const asset = await db.asset.findUnique({
      where: {
        id: assetId,
      },
      select: {
        id: true,
        assetCode: true,
        name: true,
        qrCode: {
          select: assetQrSelect,
        },
      },
    });

    if (!asset) {
      throw new Error("ASSET_NOT_FOUND");
    }

    if (asset.qrCode) {
      return {
        success: true,
        message: "QR Code asset sudah tersedia.",
        data: mapAssetQrData(asset.qrCode),
      };
    }

    const qrValue = await createUniqueQrValue();
    const token = extractAssetQrToken(qrValue);

    const created = await db.assetQrCode.create({
      data: {
        assetId: asset.id,
        qrValue,
        qrImageUrl: null,
        generatedAt: new Date(),
        generatedByUserId: session.user.id,
      },
      select: assetQrSelect,
    });

    await createAuditLog({
      userId: session.user.id,
      action: "GENERATE_QR",
      tableName: "asset_qr_codes",
      recordId: created.id,
      newValue: created,
    });

    revalidatePath(`/assets/${asset.id}`);
    revalidatePath(`/public/assets/${token}`);

    return {
      success: true,
      message: "QR Code asset berhasil dibuat.",
      data: mapAssetQrData(created),
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function regenerateAssetQr(
  assetId: string,
): Promise<ActionResult<AssetQrData>> {
  try {
    const session = await assertPermission("assets_manage");

    const asset = await db.asset.findUnique({
      where: {
        id: assetId,
      },
      select: {
        id: true,
        assetCode: true,
        name: true,
        qrCode: {
          select: assetQrSelect,
        },
      },
    });

    if (!asset) {
      throw new Error("ASSET_NOT_FOUND");
    }

    const qrValue = await createUniqueQrValue();
    const token = extractAssetQrToken(qrValue);

    const updated = await db.assetQrCode.upsert({
      where: {
        assetId: asset.id,
      },
      create: {
        assetId: asset.id,
        qrValue,
        qrImageUrl: null,
        generatedAt: new Date(),
        generatedByUserId: session.user.id,
      },
      update: {
        qrValue,
        qrImageUrl: null,
        generatedAt: new Date(),
        generatedByUserId: session.user.id,
      },
      select: assetQrSelect,
    });

    await createAuditLog({
      userId: session.user.id,
      action: "GENERATE_QR",
      tableName: "asset_qr_codes",
      recordId: updated.id,
      oldValue: asset.qrCode ?? null,
      newValue: updated,
    });

    revalidatePath(`/assets/${asset.id}`);
    revalidatePath(`/public/assets/${token}`);

    return {
      success: true,
      message: "QR Code asset berhasil dibuat ulang.",
      data: mapAssetQrData(updated),
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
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