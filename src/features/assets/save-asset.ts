import { Prisma } from "@/generated/prisma/client";
import { createAuditLog } from "@/features/audit/create-audit-log";
import type { AssetFormData } from "./schemas";

export const assetDetailSelect = {
  id: true,
  assetCode: true,
  name: true,
  brand: true,
  model: true,
  serialNumber: true,
  quantity: true,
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

function toDate(value: string | null) {
  if (!value) return null;
  return new Date(value);
}

function toDecimal(value: string | null) {
  if (!value) return null;
  return new Prisma.Decimal(value);
}

async function validateAssetRelations(
  client: Prisma.TransactionClient,
  input: AssetFormData,
) {
  const [branch, category, [type]] = await Promise.all([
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
    // Keep the type in its category until the asset write commits.
    client.$queryRaw<{ id: string; typeCode: string; name: string; categoryId: string }[]>`
      SELECT id, typeCode, name, categoryId FROM AssetType
      WHERE id = ${input.typeId} AND isActive = 1 LOCK IN SHARE MODE
    `,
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

export function hasPurchaseData(input: AssetFormData) {
  return Boolean(
    input.purchaseDate ||
    input.supplierName ||
    input.invoiceNumber ||
    input.purchasePrice ||
    input.depreciationRate ||
    input.warrantyStartDate ||
    input.warrantyEndDate ||
    input.purchaseNotes,
  );
}

export function getPurchaseData(input: AssetFormData) {
  return {
    purchaseDate: toDate(input.purchaseDate),
    supplierName: input.supplierName,
    invoiceNumber: input.invoiceNumber,
    purchasePrice: toDecimal(input.purchasePrice),
    depreciationRate: toDecimal(input.depreciationRate),
    currency: input.currency,
    warrantyStartDate: toDate(input.warrantyStartDate),
    warrantyEndDate: toDate(input.warrantyEndDate),
    notes: input.purchaseNotes,
  };
}

export async function generateNextAssetCode(
  client: Prisma.TransactionClient,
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

export function getAssetData(input: AssetFormData) {
  const {
    name,
    brand,
    model,
    serialNumber,
    quantity,
    description,
    status,
    condition,
    categoryId,
    typeId,
    currentBranchId,
    currentDepartmentId,
    currentLocationId,
    currentPicEmployeeId,
  } = input;
  return {
    name,
    brand,
    model,
    serialNumber,
    quantity,
    description,
    status,
    condition,
    categoryId,
    typeId,
    currentBranchId,
    currentDepartmentId,
    currentLocationId,
    currentPicEmployeeId,
  };
}

export async function retryAssetCode<T>(create: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await create();
    } catch (error) {
      if (
        attempt >= 3 ||
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.meta?.modelName !== "Asset"
      ) throw error;
      const adapter = error.meta.driverAdapterError as {
        cause?: { constraint?: { index?: string } };
      } | undefined;
      // Concurrent serializable imports can deadlock before the unique check.
      const duplicateCode = error.code === "P2002" &&
        adapter?.cause?.constraint?.index === "Asset_assetCode_key";
      if (!duplicateCode && error.code !== "P2034") throw error;
    }
  }
}

export async function saveAsset(
  tx: Prisma.TransactionClient,
  parsed: AssetFormData,
  userId: string,
  id?: string,
  expectedUpdatedAt?: Date,
) {
  if (id !== undefined && !expectedUpdatedAt) throw new Error("STALE_EDIT");
  const old =
    id !== undefined
      ? await tx.asset.findUniqueOrThrow({
          where: { id },
          select: { ...assetDetailSelect, aparDetail: { select: { id: true } } },
        })
      : null;
  if (parsed.status === "IN_TRANSFER" && old?.status !== parsed.status)
    throw new Error("INVALID_ASSET_STATUS");
  const { branch, category, type, department, location, pic } =
    await validateAssetRelations(tx, parsed);
  if (old?.aparDetail && category.categoryCode !== "APR")
    throw new Error("REGISTERED_APAR");
  const {
    currentBranchId,
    currentDepartmentId,
    currentLocationId,
    currentPicEmployeeId,
    status,
    condition,
  } = parsed;
  const data = getAssetData(parsed);
  const asset =
    id !== undefined
      ? await tx.asset.update({
          where: {
            id, updatedAt: expectedUpdatedAt,
            ...(category.categoryCode !== "APR" && { aparDetail: null }),
          },
          data,
        })
      : await tx.asset.create({
          data: {
            ...data,
            assetCode: await generateNextAssetCode(tx, {
              branchCode: branch.branchCode,
              categoryCode: category.categoryCode,
              typeCode: type.typeCode,
            }),
          },
        });
  if (hasPurchaseData(parsed)) {
    const purchase = getPurchaseData(parsed);
    await tx.assetPurchase.upsert({
      where: { assetId: asset.id },
      create: { assetId: asset.id, ...purchase },
      update: purchase,
    });
  } else if (old?.purchase) {
    await tx.assetPurchase.deleteMany({ where: { assetId: asset.id } });
  }
  const moved =
    old &&
    (old.currentBranchId !== currentBranchId ||
      old.currentDepartmentId !== currentDepartmentId ||
      old.currentLocationId !== currentLocationId ||
      old.currentPicEmployeeId !== currentPicEmployeeId);
  if (!old || moved || old.status !== status || old.condition !== condition) {
    await tx.assetMovement.create({
      data: {
        assetId: asset.id,
        movementType: !old
          ? "CREATED"
          : moved
            ? "ASSIGNED"
            : "CONDITION_CHANGED",
        fromBranchName: old?.currentBranch.name,
        toBranchName: branch.name,
        fromDepartmentName: old?.currentDepartment?.name,
        toDepartmentName: department?.name,
        fromLocationName: old?.currentLocation?.name,
        toLocationName: location?.name,
        fromPicName: old?.currentPicEmployee?.name,
        toPicName: pic?.name,
        notes: !old
          ? "Asset dibuat."
          : moved
            ? "Lokasi/PIC asset diperbarui."
            : "Status/kondisi asset diperbarui.",
        changedByUserId: userId,
      },
    });
  }
  const saved = await tx.asset.findUniqueOrThrow({
    where: { id: asset.id },
    select: assetDetailSelect,
  });
  await createAuditLog(
    {
      userId,
      action: old ? "UPDATE" : "CREATE",
      tableName: "assets",
      recordId: asset.id,
      oldValue: old ?? undefined,
      newValue: saved,
    },
    tx,
  );
  return asset;
}
