"use server";

import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { revalidatePath } from "next/cache";

import {
  AssetCondition,
  AssetStatus,
  DocumentType,
  MovementType,
  Prisma,
} from "@/generated/prisma/client";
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

type PrismaTransaction = Prisma.TransactionClient;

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

const assetDetailSelect = {
  id: true,
  assetCode: true,
  name: true,
  brand: true,
  model: true,
  serialNumber: true,
  description: true,
  status: true,
  condition: true,
  categoryId: true,
  typeId: true,
  currentBranchId: true,
  currentDepartmentId: true,
  currentLocationId: true,
  currentPicEmployeeId: true,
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
      departmentCode: true,
      name: true,
    },
  },
  currentLocation: {
    select: {
      locationCode: true,
      name: true,
    },
  },
  currentPicEmployee: {
    select: {
      employeeNumber: true,
      name: true,
    },
  },
  purchase: true,
  photos: {
    orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      fileName: true,
      mimeType: true,
      sizeBytes: true,
      storagePath: true,
      publicUrl: true,
      isPrimary: true,
      createdAt: true,
      uploadedByUser: {
        select: {
          name: true,
        },
      },
    },
  },
  documents: {
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      documentType: true,
      title: true,
      fileName: true,
      mimeType: true,
      sizeBytes: true,
      storagePath: true,
      publicUrl: true,
      notes: true,
      createdAt: true,
      uploadedByUser: {
        select: {
          name: true,
        },
      },
    },
  },
  movements: {
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      movementType: true,
      fromBranchName: true,
      toBranchName: true,
      fromDepartmentName: true,
      toDepartmentName: true,
      fromLocationName: true,
      toLocationName: true,
      fromPicName: true,
      toPicName: true,
      notes: true,
      createdAt: true,
      changedByUser: {
        select: {
          name: true,
        },
      },
    },
  },
} satisfies Prisma.AssetSelect;

function toIsoString(value: Date | null | undefined) {
  return value ? value.toISOString() : null;
}

function toDate(value: string | null) {
  if (!value) return null;
  return new Date(value);
}

function toDecimal(value: string | null) {
  if (!value) return null;
  return new Prisma.Decimal(value);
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

async function validateAssetRelations(
  client: PrismaTransaction | typeof db,
  input: ReturnType<typeof assetFormSchema.parse>,
) {
  const [branch, category, type] = await Promise.all([
    client.branch.findFirst({
      where: {
        id: input.currentBranchId,
        isActive: true,
      },
      select: {
        id: true,
        branchCode: true,
        name: true,
      },
    }),
    client.assetCategory.findFirst({
      where: {
        id: input.categoryId,
        isActive: true,
      },
      select: {
        id: true,
        categoryCode: true,
        name: true,
      },
    }),
    client.assetType.findFirst({
      where: {
        id: input.typeId,
        isActive: true,
      },
      select: {
        id: true,
        categoryId: true,
        typeCode: true,
        name: true,
      },
    }),
  ]);

  if (!branch) throw new Error("BRANCH_NOT_FOUND");
  if (!category) throw new Error("CATEGORY_NOT_FOUND");
  if (!type) throw new Error("TYPE_NOT_FOUND");

  if (type.categoryId !== category.id) {
    throw new Error("TYPE_NOT_MATCH_CATEGORY");
  }

  const department = input.currentDepartmentId
    ? await client.department.findFirst({
        where: {
          id: input.currentDepartmentId,
          branchId: branch.id,
          isActive: true,
        },
        select: {
          id: true,
          departmentCode: true,
          name: true,
        },
      })
    : null;

  if (input.currentDepartmentId && !department) {
    throw new Error("DEPARTMENT_NOT_MATCH_BRANCH");
  }

  const location = input.currentLocationId
    ? await client.location.findFirst({
        where: {
          id: input.currentLocationId,
          branchId: branch.id,
          isActive: true,
        },
        select: {
          id: true,
          locationCode: true,
          name: true,
        },
      })
    : null;

  if (input.currentLocationId && !location) {
    throw new Error("LOCATION_NOT_MATCH_BRANCH");
  }

  const pic = input.currentPicEmployeeId
    ? await client.employee.findFirst({
        where: {
          id: input.currentPicEmployeeId,
          branchId: branch.id,
          isActive: true,
        },
        select: {
          id: true,
          employeeNumber: true,
          name: true,
        },
      })
    : null;

  if (input.currentPicEmployeeId && !pic) {
    throw new Error("PIC_NOT_MATCH_BRANCH");
  }

  return {
    branch,
    category,
    type,
    department,
    location,
    pic,
  };
}

function hasPurchaseData(input: ReturnType<typeof assetFormSchema.parse>) {
  return Boolean(
    input.purchaseDate ||
      input.supplierName ||
      input.invoiceNumber ||
      input.purchasePrice ||
      input.warrantyStartDate ||
      input.warrantyEndDate ||
      input.purchaseNotes,
  );
}

function getPurchaseData(input: ReturnType<typeof assetFormSchema.parse>) {
  return {
    purchaseDate: toDate(input.purchaseDate),
    supplierName: input.supplierName,
    invoiceNumber: input.invoiceNumber,
    purchasePrice: toDecimal(input.purchasePrice),
    currency: input.currency,
    warrantyStartDate: toDate(input.warrantyStartDate),
    warrantyEndDate: toDate(input.warrantyEndDate),
    notes: input.purchaseNotes,
  };
}

async function generateNextAssetCode(
  client: PrismaTransaction | typeof db,
  input: {
    branchCode: string;
    categoryCode: string;
    typeCode: string;
  },
) {
  const year = new Date().getFullYear();
  const prefix = `${input.branchCode}-${input.categoryCode}-${input.typeCode}-${year}`;

  const lastAsset = await client.asset.findFirst({
    where: {
      assetCode: {
        startsWith: `${prefix}-`,
      },
    },
    orderBy: {
      assetCode: "desc",
    },
    select: {
      assetCode: true,
    },
  });

  const lastRunningNumber = lastAsset?.assetCode
    ? Number(lastAsset.assetCode.split("-").at(-1))
    : 0;

  let nextRunningNumber = Number.isFinite(lastRunningNumber)
    ? lastRunningNumber + 1
    : 1;

  while (nextRunningNumber <= 9999) {
    const candidate = `${prefix}-${String(nextRunningNumber).padStart(4, "0")}`;

    const existing = await client.asset.findUnique({
      where: {
        assetCode: candidate,
      },
      select: {
        id: true,
      },
    });

    if (!existing) {
      return candidate;
    }

    nextRunningNumber += 1;
  }

  throw new Error("INVALID_ASSET_CODE_SOURCE");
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
        { assetCode: { contains: parsed.search, mode: "insensitive" } },
        { name: { contains: parsed.search, mode: "insensitive" } },
        { brand: { contains: parsed.search, mode: "insensitive" } },
        { model: { contains: parsed.search, mode: "insensitive" } },
        { serialNumber: { contains: parsed.search, mode: "insensitive" } },
        {
          category: {
            is: {
              categoryCode: {
                contains: parsed.search,
                mode: "insensitive",
              },
            },
          },
        },
        {
          type: {
            is: {
              typeCode: {
                contains: parsed.search,
                mode: "insensitive",
              },
            },
          },
        },
        {
          currentBranch: {
            is: {
              branchCode: {
                contains: parsed.search,
                mode: "insensitive",
              },
            },
          },
        },
        {
          currentLocation: {
            is: {
              name: {
                contains: parsed.search,
                mode: "insensitive",
              },
            },
          },
        },
        {
          currentPicEmployee: {
            is: {
              name: {
                contains: parsed.search,
                mode: "insensitive",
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

    const created = await db.$transaction(async (tx) => {
      const relations = await validateAssetRelations(tx, parsed);

      const assetCode = await generateNextAssetCode(tx, {
        branchCode: relations.branch.branchCode,
        categoryCode: relations.category.categoryCode,
        typeCode: relations.type.typeCode,
      });

      const asset = await tx.asset.create({
        data: {
          assetCode,
          name: parsed.name,
          brand: parsed.brand,
          model: parsed.model,
          serialNumber: parsed.serialNumber,
          description: parsed.description,
          status: parsed.status,
          condition: parsed.condition,
          categoryId: parsed.categoryId,
          typeId: parsed.typeId,
          currentBranchId: parsed.currentBranchId,
          currentDepartmentId: parsed.currentDepartmentId,
          currentLocationId: parsed.currentLocationId,
          currentPicEmployeeId: parsed.currentPicEmployeeId,
        },
        select: assetDetailSelect,
      });

      if (hasPurchaseData(parsed)) {
        await tx.assetPurchase.create({
          data: {
            assetId: asset.id,
            ...getPurchaseData(parsed),
          },
        });
      }

      await tx.assetMovement.create({
        data: {
          assetId: asset.id,
          movementType: "CREATED",
          toBranchName: relations.branch.name,
          toDepartmentName: relations.department?.name ?? null,
          toLocationName: relations.location?.name ?? null,
          toPicName: relations.pic?.name ?? null,
          notes: "Asset dibuat.",
          changedByUserId: session.user.id,
        },
      });

      return asset;
    });

    await createAuditLog({
      userId: session.user.id,
      action: "CREATE",
      tableName: "assets",
      recordId: created.id,
      newValue: created,
    });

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
    const parsed = assetFormSchema.parse(input);

    const updated = await db.$transaction(async (tx) => {
      const oldAsset = await tx.asset.findUniqueOrThrow({
        where: { id },
        select: assetDetailSelect,
      });

      const relations = await validateAssetRelations(tx, parsed);

      const asset = await tx.asset.update({
        where: { id },
        data: {
          name: parsed.name,
          brand: parsed.brand,
          model: parsed.model,
          serialNumber: parsed.serialNumber,
          description: parsed.description,
          status: parsed.status,
          condition: parsed.condition,
          categoryId: parsed.categoryId,
          typeId: parsed.typeId,
          currentBranchId: parsed.currentBranchId,
          currentDepartmentId: parsed.currentDepartmentId,
          currentLocationId: parsed.currentLocationId,
          currentPicEmployeeId: parsed.currentPicEmployeeId,
        },
        select: assetDetailSelect,
      });

      if (hasPurchaseData(parsed)) {
        await tx.assetPurchase.upsert({
          where: {
            assetId: id,
          },
          create: {
            assetId: id,
            ...getPurchaseData(parsed),
          },
          update: getPurchaseData(parsed),
        });
      } else {
        await tx.assetPurchase.deleteMany({
          where: {
            assetId: id,
          },
        });
      }

      const locationChanged =
        oldAsset.currentBranchId !== parsed.currentBranchId ||
        oldAsset.currentDepartmentId !== parsed.currentDepartmentId ||
        oldAsset.currentLocationId !== parsed.currentLocationId ||
        oldAsset.currentPicEmployeeId !== parsed.currentPicEmployeeId;

      const conditionChanged =
        oldAsset.status !== parsed.status || oldAsset.condition !== parsed.condition;

      if (locationChanged || conditionChanged) {
        await tx.assetMovement.create({
          data: {
            assetId: id,
            movementType: locationChanged ? "ASSIGNED" : "CONDITION_CHANGED",
            fromBranchName: oldAsset.currentBranch.name,
            toBranchName: relations.branch.name,
            fromDepartmentName: oldAsset.currentDepartment?.name ?? null,
            toDepartmentName: relations.department?.name ?? null,
            fromLocationName: oldAsset.currentLocation?.name ?? null,
            toLocationName: relations.location?.name ?? null,
            fromPicName: oldAsset.currentPicEmployee?.name ?? null,
            toPicName: relations.pic?.name ?? null,
            notes: locationChanged
              ? "Lokasi/PIC asset diperbarui."
              : "Status/kondisi asset diperbarui.",
            changedByUserId: session.user.id,
          },
        });
      }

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
      message: "Asset berhasil diperbarui.",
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