"use server";

import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  AssetCondition,
  AssetStatus,
  DocumentType,
  MovementType,
  Prisma,
} from "@/generated/prisma/client";
import { assetDetailSelect, generateNextAssetCode, saveAsset } from "./save-asset";
import { createAuditLog } from "@/features/audit/create-audit-log";
import {
  assetFormSchema,
  assetListQuerySchema,
  generateAssetCodeSchema,
  uploadAssetDocumentSchema,
  type AssetFormInput,
  type AssetListQueryInput,
  type GenerateAssetCodeInput,
} from "@/features/assets/schemas";
import { getActionErrorMessage } from "@/features/master-data/shared/utils";
import { assertPermission } from "@/lib/auth/assert-permission";
import { db } from "@/lib/prisma/db";
import type { ActionResult } from "@/types/action-result";
import type { DataGridResult } from "@/types/datagrid";

export type AssetRow = {
  id: string;
  assetCode: string;
  name: string;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  status: AssetStatus;
  condition: AssetCondition;
  categoryCode: string;
  categoryName: string;
  typeCode: string;
  typeName: string;
  currentBranchCode: string;
  currentBranchName: string;
  currentDepartmentName: string | null;
  currentLocationName: string | null;
  currentPicName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AssetMutationResult = {
  id: string;
  assetCode: string;
};

export type AssetDetail = {
  id: string;
  assetCode: string;
  name: string;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  description: string | null;
  status: AssetStatus;
  condition: AssetCondition;

  categoryId: string;
  categoryCode: string;
  categoryName: string;

  typeId: string;
  typeCode: string;
  typeName: string;

  currentBranchId: string;
  currentBranchCode: string;
  currentBranchName: string;

  currentDepartmentId: string | null;
  currentDepartmentCode: string | null;
  currentDepartmentName: string | null;

  currentLocationId: string | null;
  currentLocationCode: string | null;
  currentLocationName: string | null;

  currentPicEmployeeId: string | null;
  currentPicEmployeeNumber: string | null;
  currentPicName: string | null;

  purchase: {
    id: string;
    purchaseDate: string | null;
    supplierName: string | null;
    invoiceNumber: string | null;
    purchasePrice: string | null;
    currency: string;
    warrantyStartDate: string | null;
    warrantyEndDate: string | null;
    notes: string | null;
  } | null;

  photos: {
    id: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number | null;
    storagePath: string;
    publicUrl: string | null;
    isPrimary: boolean;
    uploadedByName: string | null;
    createdAt: string;
  }[];

  documents: {
    id: string;
    documentType: DocumentType;
    title: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number | null;
    storagePath: string;
    publicUrl: string | null;
    notes: string | null;
    uploadedByName: string | null;
    createdAt: string;
  }[];

  movements: {
    id: string;
    movementType: MovementType;
    fromBranchName: string | null;
    toBranchName: string | null;
    fromDepartmentName: string | null;
    toDepartmentName: string | null;
    fromLocationName: string | null;
    toLocationName: string | null;
    fromPicName: string | null;
    toPicName: string | null;
    notes: string | null;
    changedByName: string | null;
    createdAt: string;
  }[];

  createdAt: string;
  updatedAt: string;
};

const assetPath = "/assets";

const allowedAssetOrderFields = [
  "assetCode",
  "name",
  "status",
  "condition",
  "createdAt",
  "updatedAt",
] as const;

const assetRowSelect = {
  id: true,
  assetCode: true,
  name: true,
  brand: true,
  model: true,
  serialNumber: true,
  status: true,
  condition: true,
  createdAt: true,
  updatedAt: true,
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
      name: true,
    },
  },
  currentLocation: {
    select: {
      name: true,
    },
  },
  currentPicEmployee: {
    select: {
      name: true,
    },
  },
} satisfies Prisma.AssetSelect;

function toIsoString(value: Date | null | undefined) {
  return value ? value.toISOString() : null;
}

function toDocumentType(value: unknown): DocumentType {
  const fallback = DocumentType.ASSET_DOCUMENT;

  if (typeof value !== "string") {
    return fallback;
  }

  const documentType = value.trim();

  if (!documentType) {
    return fallback;
  }

  if (Object.values(DocumentType).includes(documentType as DocumentType)) {
    return documentType as DocumentType;
  }

  return fallback;
}

function mapAssetRow(
  asset: Prisma.AssetGetPayload<{ select: typeof assetRowSelect }>,
): AssetRow {
  return {
    id: asset.id,
    assetCode: asset.assetCode,
    name: asset.name,
    brand: asset.brand,
    model: asset.model,
    serialNumber: asset.serialNumber,
    status: asset.status,
    condition: asset.condition,
    categoryCode: asset.category.categoryCode,
    categoryName: asset.category.name,
    typeCode: asset.type.typeCode,
    typeName: asset.type.name,
    currentBranchCode: asset.currentBranch.branchCode,
    currentBranchName: asset.currentBranch.name,
    currentDepartmentName: asset.currentDepartment?.name ?? null,
    currentLocationName: asset.currentLocation?.name ?? null,
    currentPicName: asset.currentPicEmployee?.name ?? null,
    createdAt: asset.createdAt.toISOString(),
    updatedAt: asset.updatedAt.toISOString(),
  };
}

function mapAssetDetail(
  asset: Prisma.AssetGetPayload<{ select: typeof assetDetailSelect }>,
): AssetDetail {
  return {
    id: asset.id,
    assetCode: asset.assetCode,
    name: asset.name,
    brand: asset.brand,
    model: asset.model,
    serialNumber: asset.serialNumber,
    description: asset.description,
    status: asset.status,
    condition: asset.condition,

    categoryId: asset.categoryId,
    categoryCode: asset.category.categoryCode,
    categoryName: asset.category.name,

    typeId: asset.typeId,
    typeCode: asset.type.typeCode,
    typeName: asset.type.name,

    currentBranchId: asset.currentBranchId,
    currentBranchCode: asset.currentBranch.branchCode,
    currentBranchName: asset.currentBranch.name,

    currentDepartmentId: asset.currentDepartmentId,
    currentDepartmentCode: asset.currentDepartment?.departmentCode ?? null,
    currentDepartmentName: asset.currentDepartment?.name ?? null,

    currentLocationId: asset.currentLocationId,
    currentLocationCode: asset.currentLocation?.locationCode ?? null,
    currentLocationName: asset.currentLocation?.name ?? null,

    currentPicEmployeeId: asset.currentPicEmployeeId,
    currentPicEmployeeNumber: asset.currentPicEmployee?.employeeNumber ?? null,
    currentPicName: asset.currentPicEmployee?.name ?? null,

    purchase: asset.purchase
      ? {
          id: asset.purchase.id,
          purchaseDate: toIsoString(asset.purchase.purchaseDate),
          supplierName: asset.purchase.supplierName,
          invoiceNumber: asset.purchase.invoiceNumber,
          purchasePrice: asset.purchase.purchasePrice?.toString() ?? null,
          currency: asset.purchase.currency,
          warrantyStartDate: toIsoString(asset.purchase.warrantyStartDate),
          warrantyEndDate: toIsoString(asset.purchase.warrantyEndDate),
          notes: asset.purchase.notes,
        }
      : null,

    photos: asset.photos.map((photo) => ({
      id: photo.id,
      fileName: photo.fileName,
      mimeType: photo.mimeType,
      sizeBytes: photo.sizeBytes,
      storagePath: photo.storagePath,
      publicUrl: photo.publicUrl,
      isPrimary: photo.isPrimary,
      uploadedByName: photo.uploadedByUser?.name ?? null,
      createdAt: photo.createdAt.toISOString(),
    })),

    documents: asset.documents.map((document) => ({
      id: document.id,
      documentType: document.documentType,
      title: document.title,
      fileName: document.fileName,
      mimeType: document.mimeType,
      sizeBytes: document.sizeBytes,
      storagePath: document.storagePath,
      publicUrl: document.publicUrl,
      notes: document.notes,
      uploadedByName: document.uploadedByUser?.name ?? null,
      createdAt: document.createdAt.toISOString(),
    })),

    movements: asset.movements.map((movement) => ({
      id: movement.id,
      movementType: movement.movementType,
      fromBranchName: movement.fromBranchName,
      toBranchName: movement.toBranchName,
      fromDepartmentName: movement.fromDepartmentName,
      toDepartmentName: movement.toDepartmentName,
      fromLocationName: movement.fromLocationName,
      toLocationName: movement.toLocationName,
      fromPicName: movement.fromPicName,
      toPicName: movement.toPicName,
      notes: movement.notes,
      changedByName: movement.changedByUser?.name ?? null,
      createdAt: movement.createdAt.toISOString(),
    })),

    createdAt: asset.createdAt.toISOString(),
    updatedAt: asset.updatedAt.toISOString(),
  };
}

function getSafeAssetOrderBy(
  orderBy: string | undefined,
  order: "asc" | "desc",
): Prisma.AssetOrderByWithRelationInput {
  const field =
    orderBy && allowedAssetOrderFields.includes(orderBy as never)
      ? orderBy
      : "createdAt";

  return {
    [field]: order,
  } as Prisma.AssetOrderByWithRelationInput;
}

export async function generateAssetCodePreview(
  input: GenerateAssetCodeInput,
): Promise<ActionResult<{ assetCode: string }>> {
  try {
    await assertPermission("assets_manage");

    const parsed = generateAssetCodeSchema.parse(input);

    const [branch, category, type] = await Promise.all([
      db.branch.findFirst({
        where: { id: parsed.currentBranchId, isActive: true },
        select: { branchCode: true },
      }),
      db.assetCategory.findFirst({
        where: { id: parsed.categoryId, isActive: true },
        select: { categoryCode: true },
      }),
      db.assetType.findFirst({
        where: {
          id: parsed.typeId,
          categoryId: parsed.categoryId,
          isActive: true,
        },
        select: { typeCode: true },
      }),
    ]);

    if (!branch || !category || !type) {
      throw new Error("INVALID_ASSET_CODE_SOURCE");
    }

    const assetCode = await generateNextAssetCode(db, {
      branchCode: branch.branchCode,
      categoryCode: category.categoryCode,
      typeCode: type.typeCode,
    });

    return {
      success: true,
      message: "Kode asset berhasil dibuat.",
      data: { assetCode },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function getAssets(
  query: AssetListQueryInput,
): Promise<DataGridResult<AssetRow>> {
  await assertPermission("assets_view_all");

  const parsed = assetListQuerySchema.parse(query);

  const filters: Prisma.AssetWhereInput[] = [];

  if (parsed.branchId) {
    filters.push({ currentBranchId: parsed.branchId });
  }

  if (parsed.categoryId) {
    filters.push({ categoryId: parsed.categoryId });
  }

  if (parsed.typeId) {
    filters.push({ typeId: parsed.typeId });
  }

  if (parsed.status) {
    filters.push({ status: parsed.status });
  }

  if (parsed.condition) {
    filters.push({ condition: parsed.condition });
  }

  if (parsed.search) {
    filters.push({
      OR: [
        { assetCode: { contains: parsed.search } },
        { name: { contains: parsed.search } },
        { brand: { contains: parsed.search } },
        { model: { contains: parsed.search } },
        { serialNumber: { contains: parsed.search } },
        {
          category: {
            is: {
              categoryCode: {
                contains: parsed.search,
              },
            },
          },
        },
        {
          type: {
            is: {
              typeCode: {
                contains: parsed.search,
              },
            },
          },
        },
        {
          currentBranch: {
            is: {
              branchCode: {
                contains: parsed.search,
              },
            },
          },
        },
        {
          currentLocation: {
            is: {
              name: {
                contains: parsed.search,
              },
            },
          },
        },
        {
          currentPicEmployee: {
            is: {
              name: {
                contains: parsed.search,
              },
            },
          },
        },
      ],
    });
  }

  const where: Prisma.AssetWhereInput =
    filters.length > 0 ? { AND: filters } : {};

  const [assets, total] = await Promise.all([
    db.asset.findMany({
      where,
      skip: parsed.page * parsed.pageSize,
      take: parsed.pageSize,
      orderBy: getSafeAssetOrderBy(parsed.orderBy, parsed.order),
      select: assetRowSelect,
    }),
    db.asset.count({ where }),
  ]);

  return {
    rows: assets.map(mapAssetRow),
    total,
  };
}

export async function getAssetDetail(id: string): Promise<AssetDetail | null> {
  await assertPermission("assets_view_all");

  const asset = await db.asset.findUnique({
    where: { id },
    select: assetDetailSelect,
  });

  if (!asset) return null;

  return mapAssetDetail(asset);
}

export async function createAsset(
  input: AssetFormInput,
): Promise<ActionResult<AssetMutationResult>> {
  try {
    const session = await assertPermission("assets_manage");
    const parsed = assetFormSchema.parse(input);

    const created = await db.$transaction(tx => saveAsset(tx, parsed, session.user.id));
    revalidatePath(assetPath);

    return {
      success: true,
      message: "Asset berhasil dibuat.",
      data: {
        id: created.id,
        assetCode: created.assetCode,
      },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function updateAsset(
  id: string,
  input: AssetFormInput,
): Promise<ActionResult<AssetMutationResult>> {
  try {
    const session = await assertPermission("assets_manage");
    z.string().min(1).parse(id);
    const parsed = assetFormSchema.parse(input);

    const updated = await db.$transaction(tx => saveAsset(tx, parsed, session.user.id, id));
    revalidatePath(assetPath);
    revalidatePath(`${assetPath}/${id}`);

    return {
      success: true,
      message: "Asset berhasil diperbarui.",
      data: {
        id: updated.id,
        assetCode: updated.assetCode,
      },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function archiveAsset(
  id: string,
): Promise<ActionResult<AssetMutationResult>> {
  try {
    const session = await assertPermission("assets_manage");

    const updated = await db.$transaction(async (tx) => {
      const oldAsset = await tx.asset.findUniqueOrThrow({
        where: { id },
        select: assetDetailSelect,
      });

      const asset = await tx.asset.update({
        where: { id },
        data: {
          status: "ARCHIVED",
        },
        select: assetDetailSelect,
      });

      await tx.assetMovement.create({
        data: {
          assetId: id,
          movementType: "DISPOSED",
          fromBranchName: oldAsset.currentBranch.name,
          fromDepartmentName: oldAsset.currentDepartment?.name ?? null,
          fromLocationName: oldAsset.currentLocation?.name ?? null,
          fromPicName: oldAsset.currentPicEmployee?.name ?? null,
          notes: "Asset diarsipkan/nonaktifkan.",
          changedByUserId: session.user.id,
        },
      });

      return {
        oldAsset,
        asset,
      };
    });

    await createAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      tableName: "assets",
      recordId: updated.asset.id,
      oldValue: updated.oldAsset,
      newValue: updated.asset,
    });

    revalidatePath(assetPath);
    revalidatePath(`${assetPath}/${id}`);

    return {
      success: true,
      message: "Asset berhasil diarsipkan.",
      data: {
        id: updated.asset.id,
        assetCode: updated.asset.assetCode,
      },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

function ensureFile(value: FormDataEntryValue | null): File {
  if (!value || typeof value === "string") {
    throw new Error("FILE_REQUIRED");
  }

  if (!(value instanceof File)) {
    throw new Error("INVALID_FILE");
  }

  if (value.size <= 0) {
    throw new Error("FILE_REQUIRED");
  }

  return value;
}

function sanitizeFileName(fileName: string) {
  return fileName
    .trim()
    .replace(/[^\w.\- ]+/g, "_")
    .replace(/\s+/g, "_");
}

async function saveAssetFile(input: {
  assetId: string;
  file: File;
  subFolder: "photos" | "documents";
  allowedMimeTypes: string[];
  maxSizeBytes: number;
}) {
  const { assetId, file, subFolder, allowedMimeTypes, maxSizeBytes } = input;

  if (!allowedMimeTypes.includes(file.type)) {
    throw new Error("FILE_TYPE_NOT_ALLOWED");
  }

  if (file.size > maxSizeBytes) {
    throw new Error("FILE_TOO_LARGE");
  }

  const safeOriginalName = sanitizeFileName(file.name);
  const extension = path.extname(safeOriginalName);
  const storedFileName = `${randomUUID()}${extension || ""}`;

  const relativeDirectory = path.posix.join("uploads", "assets", assetId, subFolder);
  const relativeStoragePath = path.posix.join(relativeDirectory, storedFileName);
  const absoluteDirectory = path.join(
    process.cwd(),
    "public",
    ...relativeDirectory.split("/"),
  );
  const absoluteFilePath = path.join(absoluteDirectory, storedFileName);

  await mkdir(absoluteDirectory, { recursive: true });

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(absoluteFilePath, buffer);

  return {
    fileName: safeOriginalName,
    mimeType: file.type,
    sizeBytes: file.size,
    storagePath: relativeStoragePath,
    publicUrl: `/${relativeStoragePath}`,
  };
}

async function removePublicFile(storagePath: string) {
  try {
    const absoluteFilePath = path.join(
      process.cwd(),
      "public",
      ...storagePath.split("/"),
    );

    await rm(absoluteFilePath, { force: true });
  } catch {
    // File removal failure should not block DB update.
  }
}

export async function uploadAssetPhoto(
  assetId: string,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await assertPermission("assets_manage");

    const asset = await db.asset.findUnique({
      where: { id: assetId },
      select: { id: true },
    });

    if (!asset) throw new Error("ASSET_NOT_FOUND");

    const file = ensureFile(formData.get("file"));
    const requestedPrimary =
      formData.get("isPrimary") === "true" || formData.get("isPrimary") === "on";

    const fileMeta = await saveAssetFile({
      assetId,
      file,
      subFolder: "photos",
      allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
      maxSizeBytes: 5 * 1024 * 1024,
    });

    const created = await db.$transaction(async (tx) => {
      const existingPhotoCount = await tx.assetPhoto.count({
        where: { assetId },
      });

      const isPrimary = requestedPrimary || existingPhotoCount === 0;

      if (isPrimary) {
        await tx.assetPhoto.updateMany({
          where: { assetId },
          data: { isPrimary: false },
        });
      }

      return tx.assetPhoto.create({
        data: {
          assetId,
          ...fileMeta,
          isPrimary,
          uploadedByUserId: session.user.id,
        },
      });
    });

    await createAuditLog({
      userId: session.user.id,
      action: "UPLOAD",
      tableName: "asset_photos",
      recordId: created.id,
      newValue: created,
    });

    revalidatePath(`${assetPath}/${assetId}`);

    return {
      success: true,
      message: "Foto asset berhasil diupload.",
      data: { id: created.id },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function setPrimaryAssetPhoto(
  assetId: string,
  photoId: string,
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await assertPermission("assets_manage");

    const photo = await db.assetPhoto.findFirst({
      where: {
        id: photoId,
        assetId,
      },
    });

    if (!photo) throw new Error("PHOTO_NOT_FOUND");

    await db.$transaction(async (tx) => {
      await tx.assetPhoto.updateMany({
        where: { assetId },
        data: { isPrimary: false },
      });

      await tx.assetPhoto.update({
        where: { id: photoId },
        data: { isPrimary: true },
      });
    });

    await createAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      tableName: "asset_photos",
      recordId: photoId,
      oldValue: photo,
      newValue: { ...photo, isPrimary: true },
    });

    revalidatePath(`${assetPath}/${assetId}`);

    return {
      success: true,
      message: "Foto utama berhasil diperbarui.",
      data: { id: photoId },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function deleteAssetPhoto(
  assetId: string,
  photoId: string,
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await assertPermission("assets_manage");

    const photo = await db.assetPhoto.findFirst({
      where: {
        id: photoId,
        assetId,
      },
    });

    if (!photo) throw new Error("PHOTO_NOT_FOUND");

    await db.assetPhoto.delete({
      where: { id: photoId },
    });

    await removePublicFile(photo.storagePath);

    await createAuditLog({
      userId: session.user.id,
      action: "DELETE",
      tableName: "asset_photos",
      recordId: photo.id,
      oldValue: photo,
    });

    revalidatePath(`${assetPath}/${assetId}`);

    return {
      success: true,
      message: "Foto asset berhasil dihapus.",
      data: { id: photoId },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function uploadAssetDocument(
  assetId: string,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await assertPermission("assets_manage");

    const asset = await db.asset.findUnique({
      where: { id: assetId },
      select: { id: true },
    });

    if (!asset) throw new Error("ASSET_NOT_FOUND");

    const file = ensureFile(formData.get("file"));

    const parsed = uploadAssetDocumentSchema.parse({
      title: formData.get("title"),
      documentType: formData.get("documentType") ?? DocumentType.ASSET_DOCUMENT,
      notes: formData.get("notes"),
    });

    const documentType = toDocumentType(parsed.documentType);

    const fileMeta = await saveAssetFile({
      assetId,
      file,
      subFolder: "documents",
      allowedMimeTypes: ["application/pdf", "image/jpeg", "image/png"],
      maxSizeBytes: 10 * 1024 * 1024,
    });

    const created = await db.assetDocument.create({
      data: {
        assetId,
        documentType,
        title: parsed.title,
        notes: parsed.notes,
        ...fileMeta,
        uploadedByUserId: session.user.id,
      },
    });

    await createAuditLog({
      userId: session.user.id,
      action: "UPLOAD",
      tableName: "asset_documents",
      recordId: created.id,
      newValue: created,
    });

    revalidatePath(`${assetPath}/${assetId}`);

    return {
      success: true,
      message: "Dokumen asset berhasil diupload.",
      data: { id: created.id },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function deleteAssetDocument(
  assetId: string,
  documentId: string,
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await assertPermission("assets_manage");

    const document = await db.assetDocument.findFirst({
      where: {
        id: documentId,
        assetId,
      },
    });

    if (!document) throw new Error("DOCUMENT_NOT_FOUND");

    await db.assetDocument.delete({
      where: { id: documentId },
    });

    await removePublicFile(document.storagePath);

    await createAuditLog({
      userId: session.user.id,
      action: "DELETE",
      tableName: "asset_documents",
      recordId: document.id,
      oldValue: document,
    });

    revalidatePath(`${assetPath}/${assetId}`);

    return {
      success: true,
      message: "Dokumen asset berhasil dihapus.",
      data: { id: documentId },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}