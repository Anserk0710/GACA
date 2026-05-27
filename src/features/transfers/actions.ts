"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";

import {
  AssetStatus,
  Prisma,
  TransferStatus,
  type UserRole,
} from "@/generated/prisma/client";
import { createAuditLog } from "@/features/audit/create-audit-log";
import { hasPermission } from "@/features/auth/permissions";
import { getActionErrorMessage } from "@/features/master-data/shared/utils";
import {
  activeTransferStatuses,
  createTransferSchema,
  transferListQuerySchema,
  transferRejectSchema,
  transferReviewSchema,
  transferRevisionSchema,
  transferSignatureSchema,
  transferableAssetStatuses,
  type CreateTransferInput,
  type TransferListQueryInput,
  type TransferRejectInput,
  type TransferReviewInput,
  type TransferRevisionInput,
  type TransferSignatureInput,
} from "@/features/transfers/schemas";
import { assertPermission } from "@/lib/auth/assert-permission";
import { db } from "@/lib/prisma/db";
import { getPublicTransferDocumentUrl } from "@/lib/utils/get-app-url";
import type { ActionResult } from "@/types/action-result";
import type { DataGridResult } from "@/types/datagrid";

export type TransferRow = {
  id: string;
  transferNumber: string;
  status: TransferStatus;
  assetCode: string;
  assetName: string;
  fromBranchName: string | null;
  toBranchName: string | null;
  fromLocationName: string | null;
  toLocationName: string | null;
  fromPicName: string | null;
  toPicName: string | null;
  requestedByName: string;
  requestedAt: string;
};

export type TransferDetail = {
  id: string;
  transferNumber: string;
  status: TransferStatus;
  reason: string | null;
  gaNotes: string | null;
  rejectReason: string | null;
  revisionNotes: string | null;

  assetId: string;
  assetCode: string;
  assetName: string;
  assetStatus: AssetStatus;

  fromBranchName: string | null;
  toBranchName: string | null;
  fromDepartmentName: string | null;
  toDepartmentName: string | null;
  fromLocationName: string | null;
  toLocationName: string | null;
  fromPicName: string | null;
  toPicName: string | null;

  requestedByName: string;
  reviewedByName: string | null;

  requestedAt: string;
  reviewedAt: string | null;
  releasedAt: string | null;
  receivedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;

  publicDocument: {
    token: string;
    publicUrl: string;
    revokedAt: string | null;
    createdAt: string;
    updatedAt: string;
  } | null;

  signatures: {
    id: string;
    signatureRole: string;
    signerName: string;
    signerTitle: string | null;
    signatureImageUrl: string;
    signedByName: string | null;
    signedAt: string;
  }[];

  movements: {
    id: string;
    movementType: string;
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
};

type TransferMutationResult = {
  id: string;
  transferNumber: string;
};

export type PublicTransferDocumentDetail = {
  token: string;
  transferNumber: string;
  status: TransferStatus;
  assetCode: string;
  assetName: string;
  fromBranchName: string | null;
  toBranchName: string | null;
  fromDepartmentName: string | null;
  toDepartmentName: string | null;
  requestedAt: string;
  releasedAt: string | null;
  receivedAt: string | null;
  completedAt: string | null;
  signatures: {
    signatureRole: string;
    signerName: string;
    signerTitle: string | null;
    signedAt: string;
  }[];
};

type DestinationSnapshot = {
  toBranchId: string;
  toDepartmentId: string | null;
  toLocationId: string | null;
  toPicEmployeeId: string | null;
  toBranchName: string;
  toDepartmentName: string | null;
  toLocationName: string | null;
  toPicName: string | null;
};

const transferPath = "/transfers";

const releaseAdminRoles: readonly UserRole[] = ["SUPER_ADMIN", "ADMIN_GA"];

function isReleaseAdmin(role: UserRole) {
  return releaseAdminRoles.includes(role);
}

function canUserReleaseTransfer(input: {
  role: UserRole;
  userId: string;
  fromPicUserId: string | null | undefined;
}) {
  if (isReleaseAdmin(input.role)) {
    return true;
  }

  return Boolean(input.fromPicUserId && input.fromPicUserId === input.userId);
}

const transferRowSelect = {
  id: true,
  transferNumber: true,
  status: true,
  requestedAt: true,
  asset: {
    select: {
      assetCode: true,
      name: true,
    },
  },
  fromBranch: {
    select: {
      branchCode: true,
      name: true,
    },
  },
  toBranch: {
    select: {
      branchCode: true,
      name: true,
    },
  },
  fromLocation: {
    select: {
      locationCode: true,
      name: true,
    },
  },
  toLocation: {
    select: {
      locationCode: true,
      name: true,
    },
  },
  fromPicEmployee: {
    select: {
      employeeNumber: true,
      name: true,
    },
  },
  toPicEmployee: {
    select: {
      employeeNumber: true,
      name: true,
    },
  },
  requestedByUser: {
    select: {
      name: true,
    },
  },
} satisfies Prisma.AssetTransferSelect;

const transferDetailSelect = {
  id: true,
  transferNumber: true,
  status: true,
  reason: true,
  gaNotes: true,
  rejectReason: true,
  revisionNotes: true,
  requestedAt: true,
  reviewedAt: true,
  releasedAt: true,
  receivedAt: true,
  completedAt: true,
  cancelledAt: true,
  createdAt: true,
  updatedAt: true,
  assetId: true,
  asset: {
    select: {
      assetCode: true,
      name: true,
      status: true,
    },
  },
  fromBranch: {
    select: {
      branchCode: true,
      name: true,
    },
  },
  toBranch: {
    select: {
      branchCode: true,
      name: true,
    },
  },
  fromDepartment: {
    select: {
      departmentCode: true,
      name: true,
    },
  },
  toDepartment: {
    select: {
      departmentCode: true,
      name: true,
    },
  },
  fromLocation: {
    select: {
      locationCode: true,
      name: true,
    },
  },
  toLocation: {
    select: {
      locationCode: true,
      name: true,
    },
  },
  fromPicEmployee: {
    select: {
      employeeNumber: true,
      name: true,
    },
  },
  toPicEmployee: {
    select: {
      employeeNumber: true,
      name: true,
    },
  },
  requestedByUser: {
    select: {
      name: true,
    },
  },
  reviewedByUser: {
    select: {
      name: true,
    },
  },
  signatures: {
    orderBy: {
      signedAt: "asc",
    },
    select: {
      id: true,
      signatureRole: true,
      signerName: true,
      signerTitle: true,
      signatureImageUrl: true,
      signedAt: true,
      signedByUser: {
        select: {
          name: true,
        },
      },
    },
  },
  movements: {
    orderBy: {
      createdAt: "desc",
    },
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
  publicDocument: {
    select: {
      token: true,
      revokedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  },
} satisfies Prisma.AssetTransferSelect;

function formatOrg(
  code: string | null | undefined,
  name: string | null | undefined,
) {
  if (!name) return null;
  return code ? `${code} - ${name}` : name;
}

function formatPerson(
  employeeNumber: string | null | undefined,
  name: string | null | undefined,
) {
  if (!name) return null;
  return employeeNumber ? `${employeeNumber} - ${name}` : name;
}

function mapTransferRow(
  transfer: Prisma.AssetTransferGetPayload<{
    select: typeof transferRowSelect;
  }>,
): TransferRow {
  return {
    id: transfer.id,
    transferNumber: transfer.transferNumber,
    status: transfer.status,
    assetCode: transfer.asset.assetCode,
    assetName: transfer.asset.name,
    fromBranchName: formatOrg(
      transfer.fromBranch?.branchCode,
      transfer.fromBranch?.name,
    ),
    toBranchName: formatOrg(
      transfer.toBranch?.branchCode,
      transfer.toBranch?.name,
    ),
    fromLocationName: formatOrg(
      transfer.fromLocation?.locationCode,
      transfer.fromLocation?.name,
    ),
    toLocationName: formatOrg(
      transfer.toLocation?.locationCode,
      transfer.toLocation?.name,
    ),
    fromPicName: formatPerson(
      transfer.fromPicEmployee?.employeeNumber,
      transfer.fromPicEmployee?.name,
    ),
    toPicName: formatPerson(
      transfer.toPicEmployee?.employeeNumber,
      transfer.toPicEmployee?.name,
    ),
    requestedByName: transfer.requestedByUser.name,
    requestedAt: transfer.requestedAt.toISOString(),
  };
}

function mapTransferDetail(
  transfer: Prisma.AssetTransferGetPayload<{
    select: typeof transferDetailSelect;
  }>,
): TransferDetail {
  return {
    id: transfer.id,
    transferNumber: transfer.transferNumber,
    status: transfer.status,
    reason: transfer.reason,
    gaNotes: transfer.gaNotes,
    rejectReason: transfer.rejectReason,
    revisionNotes: transfer.revisionNotes,

    assetId: transfer.assetId,
    assetCode: transfer.asset.assetCode,
    assetName: transfer.asset.name,
    assetStatus: transfer.asset.status,

    fromBranchName: formatOrg(
      transfer.fromBranch?.branchCode,
      transfer.fromBranch?.name,
    ),
    toBranchName: formatOrg(
      transfer.toBranch?.branchCode,
      transfer.toBranch?.name,
    ),
    fromDepartmentName: formatOrg(
      transfer.fromDepartment?.departmentCode,
      transfer.fromDepartment?.name,
    ),
    toDepartmentName: formatOrg(
      transfer.toDepartment?.departmentCode,
      transfer.toDepartment?.name,
    ),
    fromLocationName: formatOrg(
      transfer.fromLocation?.locationCode,
      transfer.fromLocation?.name,
    ),
    toLocationName: formatOrg(
      transfer.toLocation?.locationCode,
      transfer.toLocation?.name,
    ),
    fromPicName: formatPerson(
      transfer.fromPicEmployee?.employeeNumber,
      transfer.fromPicEmployee?.name,
    ),
    toPicName: formatPerson(
      transfer.toPicEmployee?.employeeNumber,
      transfer.toPicEmployee?.name,
    ),

    requestedByName: transfer.requestedByUser.name,
    reviewedByName: transfer.reviewedByUser?.name ?? null,

    requestedAt: transfer.requestedAt.toISOString(),
    reviewedAt: transfer.reviewedAt?.toISOString() ?? null,
    releasedAt: transfer.releasedAt?.toISOString() ?? null,
    receivedAt: transfer.receivedAt?.toISOString() ?? null,
    completedAt: transfer.completedAt?.toISOString() ?? null,
    cancelledAt: transfer.cancelledAt?.toISOString() ?? null,
    createdAt: transfer.createdAt.toISOString(),
    updatedAt: transfer.updatedAt.toISOString(),

    publicDocument: transfer.publicDocument
      ? {
          token: transfer.publicDocument.token,
          publicUrl: getPublicTransferDocumentUrl(
            transfer.publicDocument.token,
          ),
          revokedAt: transfer.publicDocument.revokedAt?.toISOString() ?? null,
          createdAt: transfer.publicDocument.createdAt.toISOString(),
          updatedAt: transfer.publicDocument.updatedAt.toISOString(),
        }
      : null,

    signatures: transfer.signatures.map((signature) => ({
      id: signature.id,
      signatureRole: signature.signatureRole,
      signerName: signature.signerName,
      signerTitle: signature.signerTitle,
      signatureImageUrl: signature.signatureImageUrl,
      signedByName: signature.signedByUser?.name ?? null,
      signedAt: signature.signedAt.toISOString(),
    })),

    movements: transfer.movements.map((movement) => ({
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
  };
}

function getSafeTransferOrderBy(
  orderBy: string | undefined,
  order: "asc" | "desc",
): Prisma.AssetTransferOrderByWithRelationInput {
  const allowedFields = [
    "transferNumber",
    "status",
    "requestedAt",
    "createdAt",
    "updatedAt",
  ];

  const field =
    orderBy && allowedFields.includes(orderBy) ? orderBy : "requestedAt";

  return {
    [field]: order,
  } as Prisma.AssetTransferOrderByWithRelationInput;
}

async function generateTransferNumber(
  tx: Prisma.TransactionClient | typeof db,
) {
  const year = new Date().getFullYear();
  const prefix = `TRF-${year}`;

  const lastTransfer = await tx.assetTransfer.findFirst({
    where: {
      transferNumber: {
        startsWith: `${prefix}-`,
      },
    },
    orderBy: {
      transferNumber: "desc",
    },
    select: {
      transferNumber: true,
    },
  });

  const lastNumber = lastTransfer?.transferNumber
    ? Number(lastTransfer.transferNumber.split("-").at(-1))
    : 0;

  const nextNumber = Number.isFinite(lastNumber) ? lastNumber + 1 : 1;

  return `${prefix}-${String(nextNumber).padStart(6, "0")}`;
}

async function validateDestination(
  tx: Prisma.TransactionClient | typeof db,
  input: {
    toBranchId: string;
    toDepartmentId: string | null;
    toLocationId: string | null;
    toPicEmployeeId: string | null;
  },
): Promise<DestinationSnapshot> {
  const branch = await tx.branch.findFirst({
    where: {
      id: input.toBranchId,
      isActive: true,
    },
    select: {
      id: true,
      branchCode: true,
      name: true,
    },
  });

  if (!branch) {
    throw new Error("TRANSFER_DESTINATION_INVALID");
  }

  const department = input.toDepartmentId
    ? await tx.department.findFirst({
        where: {
          id: input.toDepartmentId,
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

  if (input.toDepartmentId && !department) {
    throw new Error("TRANSFER_DEPARTMENT_NOT_MATCH_BRANCH");
  }

  const location = input.toLocationId
    ? await tx.location.findFirst({
        where: {
          id: input.toLocationId,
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

  if (input.toLocationId && !location) {
    throw new Error("TRANSFER_LOCATION_NOT_MATCH_BRANCH");
  }

  const pic = input.toPicEmployeeId
    ? await tx.employee.findFirst({
        where: {
          id: input.toPicEmployeeId,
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

  if (input.toPicEmployeeId && !pic) {
    throw new Error("TRANSFER_PIC_NOT_MATCH_BRANCH");
  }

  return {
    toBranchId: branch.id,
    toDepartmentId: department?.id ?? null,
    toLocationId: location?.id ?? null,
    toPicEmployeeId: pic?.id ?? null,
    toBranchName: formatOrg(branch.branchCode, branch.name) ?? branch.name,
    toDepartmentName: department
      ? formatOrg(department.departmentCode, department.name)
      : null,
    toLocationName: location
      ? formatOrg(location.locationCode, location.name)
      : null,
    toPicName: pic ? formatPerson(pic.employeeNumber, pic.name) : null,
  };
}

function getFinalAssetStatus(toPicEmployeeId: string | null): AssetStatus {
  return toPicEmployeeId ? "IN_USE" : "AVAILABLE";
}

export async function getTransfers(
  query: TransferListQueryInput,
): Promise<DataGridResult<TransferRow>> {
  await assertPermission("transfers_view_all");

  const parsed = transferListQuerySchema.parse(query);

  const filters: Prisma.AssetTransferWhereInput[] = [];

  if (parsed.status) {
    filters.push({ status: parsed.status });
  }

  if (parsed.search) {
    filters.push({
      OR: [
        { transferNumber: { contains: parsed.search, mode: "insensitive" } },
        {
          asset: {
            is: {
              assetCode: { contains: parsed.search, mode: "insensitive" },
            },
          },
        },
        {
          asset: {
            is: {
              name: { contains: parsed.search, mode: "insensitive" },
            },
          },
        },
        {
          requestedByUser: {
            is: {
              name: { contains: parsed.search, mode: "insensitive" },
            },
          },
        },
      ],
    });
  }

  const where: Prisma.AssetTransferWhereInput =
    filters.length > 0 ? { AND: filters } : {};

  const [transfers, total] = await Promise.all([
    db.assetTransfer.findMany({
      where,
      skip: parsed.page * parsed.pageSize,
      take: parsed.pageSize,
      orderBy: getSafeTransferOrderBy(parsed.orderBy, parsed.order),
      select: transferRowSelect,
    }),
    db.assetTransfer.count({ where }),
  ]);

  return {
    rows: transfers.map(mapTransferRow),
    total,
  };
}

export async function getTransferDetail(
  id: string,
): Promise<TransferDetail | null> {
  await assertPermission("transfers_view_all");

  const transfer = await db.assetTransfer.findUnique({
    where: { id },
    select: transferDetailSelect,
  });

  if (!transfer) return null;

  return mapTransferDetail(transfer);
}

export async function canCurrentUserReleaseTransfer(id: string) {
  const session = await assertPermission("transfers_view_all");

  if (isReleaseAdmin(session.user.role)) {
    return true;
  }

  if (!hasPermission(session.user.role, "transfers_sign")) {
    return false;
  }

  const transfer = await db.assetTransfer.findUnique({
    where: { id },
    select: {
      fromPicEmployee: {
        select: {
          userId: true,
        },
      },
    },
  });

  if (!transfer) {
    return false;
  }

  return canUserReleaseTransfer({
    role: session.user.role,
    userId: session.user.id,
    fromPicUserId: transfer.fromPicEmployee?.userId,
  });
}

export async function createTransferRequest(
  input: CreateTransferInput,
): Promise<ActionResult<TransferMutationResult>> {
  try {
    const session = await assertPermission("transfers_create");
    const parsed = createTransferSchema.parse(input);

    const created = await db.$transaction(async (tx) => {
      const asset = await tx.asset.findUnique({
        where: { id: parsed.assetId },
        select: {
          id: true,
          assetCode: true,
          name: true,
          status: true,
          currentBranchId: true,
          currentDepartmentId: true,
          currentLocationId: true,
          currentPicEmployeeId: true,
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
        },
      });

      if (!asset) {
        throw new Error("TRANSFER_ASSET_NOT_FOUND");
      }

      if (!transferableAssetStatuses.includes(asset.status as never)) {
        throw new Error("TRANSFER_ASSET_NOT_ALLOWED");
      }

      const activeTransfer = await tx.assetTransfer.findFirst({
        where: {
          assetId: asset.id,
          status: {
            in: activeTransferStatuses,
          },
        },
        select: {
          id: true,
        },
      });

      if (activeTransfer) {
        throw new Error("TRANSFER_ACTIVE_EXISTS");
      }

      const destination = await validateDestination(tx, {
        toBranchId: parsed.toBranchId,
        toDepartmentId: parsed.toDepartmentId,
        toLocationId: parsed.toLocationId,
        toPicEmployeeId: parsed.toPicEmployeeId,
      });

      const transferNumber = await generateTransferNumber(tx);

      return tx.assetTransfer.create({
        data: {
          transferNumber,
          assetId: asset.id,
          status: "REQUESTED",
          reason: parsed.reason,

          fromBranchId: asset.currentBranchId,
          fromDepartmentId: asset.currentDepartmentId,
          fromLocationId: asset.currentLocationId,
          fromPicEmployeeId: asset.currentPicEmployeeId,

          toBranchId: destination.toBranchId,
          toDepartmentId: destination.toDepartmentId,
          toLocationId: destination.toLocationId,
          toPicEmployeeId: destination.toPicEmployeeId,

          requestedByUserId: session.user.id,
        },
        select: transferDetailSelect,
      });
    });

    await createAuditLog({
      userId: session.user.id,
      action: "TRANSFER_REQUEST",
      tableName: "asset_transfers",
      recordId: created.id,
      newValue: created,
    });

    revalidatePath(transferPath);

    return {
      success: true,
      message: "Request transfer berhasil dibuat.",
      data: {
        id: created.id,
        transferNumber: created.transferNumber,
      },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function markTransferUnderReview(
  id: string,
): Promise<ActionResult<TransferMutationResult>> {
  try {
    const session = await assertPermission("transfers_review");

    const oldValue = await db.assetTransfer.findUniqueOrThrow({
      where: { id },
      select: transferDetailSelect,
    });

    if (
      oldValue.status !== "REQUESTED" &&
      oldValue.status !== "REVISION_REQUESTED"
    ) {
      throw new Error("TRANSFER_INVALID_STATUS");
    }

    const updated = await db.assetTransfer.update({
      where: { id },
      data: {
        status: "UNDER_REVIEW",
        reviewedByUserId: session.user.id,
        reviewedAt: new Date(),
      },
      select: transferDetailSelect,
    });

    await createAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      tableName: "asset_transfers",
      recordId: updated.id,
      oldValue,
      newValue: updated,
    });

    revalidatePath(transferPath);
    revalidatePath(`${transferPath}/${id}`);

    return {
      success: true,
      message: "Transfer masuk tahap review.",
      data: {
        id: updated.id,
        transferNumber: updated.transferNumber,
      },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function approveTransfer(
  id: string,
  input: TransferReviewInput,
): Promise<ActionResult<TransferMutationResult>> {
  try {
    const session = await assertPermission("transfers_review");
    const parsed = transferReviewSchema.parse(input);

    const result = await db.$transaction(async (tx) => {
      const oldValue = await tx.assetTransfer.findUniqueOrThrow({
        where: { id },
        select: transferDetailSelect,
      });

      if (
        oldValue.status !== "REQUESTED" &&
        oldValue.status !== "UNDER_REVIEW" &&
        oldValue.status !== "REVISION_REQUESTED"
      ) {
        throw new Error("TRANSFER_INVALID_STATUS");
      }

      if (
        oldValue.asset.status === "LOST" ||
        oldValue.asset.status === "DISPOSED" ||
        oldValue.asset.status === "ARCHIVED" ||
        oldValue.asset.status === "BROKEN"
      ) {
        throw new Error("TRANSFER_ASSET_NOT_ALLOWED");
      }

      await tx.asset.update({
        where: { id: oldValue.assetId },
        data: {
          status: "IN_TRANSFER",
        },
      });

      const updated = await tx.assetTransfer.update({
        where: { id },
        data: {
          status: "APPROVED",
          gaNotes: parsed.notes,
          reviewedByUserId: session.user.id,
          reviewedAt: new Date(),
        },
        select: transferDetailSelect,
      });

      return { oldValue, updated };
    });

    await createAuditLog({
      userId: session.user.id,
      action: "APPROVE",
      tableName: "asset_transfers",
      recordId: result.updated.id,
      oldValue: result.oldValue,
      newValue: result.updated,
    });

    revalidatePath(transferPath);
    revalidatePath(`${transferPath}/${id}`);

    return {
      success: true,
      message: "Transfer berhasil disetujui.",
      data: {
        id: result.updated.id,
        transferNumber: result.updated.transferNumber,
      },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function rejectTransfer(
  id: string,
  input: TransferRejectInput,
): Promise<ActionResult<TransferMutationResult>> {
  try {
    const session = await assertPermission("transfers_review");
    const parsed = transferRejectSchema.parse(input);

    const result = await db.$transaction(async (tx) => {
      const oldValue = await tx.assetTransfer.findUniqueOrThrow({
        where: { id },
        select: transferDetailSelect,
      });

      if (
        oldValue.status !== "REQUESTED" &&
        oldValue.status !== "UNDER_REVIEW" &&
        oldValue.status !== "REVISION_REQUESTED"
      ) {
        throw new Error("TRANSFER_INVALID_STATUS");
      }

      const updated = await tx.assetTransfer.update({
        where: { id },
        data: {
          status: "REJECTED",
          rejectReason: parsed.rejectReason,
          reviewedByUserId: session.user.id,
          reviewedAt: new Date(),
        },
        select: transferDetailSelect,
      });

      return { oldValue, updated };
    });

    await createAuditLog({
      userId: session.user.id,
      action: "REJECT",
      tableName: "asset_transfers",
      recordId: result.updated.id,
      oldValue: result.oldValue,
      newValue: result.updated,
    });

    revalidatePath(transferPath);
    revalidatePath(`${transferPath}/${id}`);

    return {
      success: true,
      message: "Transfer berhasil ditolak.",
      data: {
        id: result.updated.id,
        transferNumber: result.updated.transferNumber,
      },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function requestTransferRevision(
  id: string,
  input: TransferRevisionInput,
): Promise<ActionResult<TransferMutationResult>> {
  try {
    const session = await assertPermission("transfers_review");
    const parsed = transferRevisionSchema.parse(input);

    const oldValue = await db.assetTransfer.findUniqueOrThrow({
      where: { id },
      select: transferDetailSelect,
    });

    if (oldValue.status !== "REQUESTED" && oldValue.status !== "UNDER_REVIEW") {
      throw new Error("TRANSFER_INVALID_STATUS");
    }

    const updated = await db.assetTransfer.update({
      where: { id },
      data: {
        status: "REVISION_REQUESTED",
        revisionNotes: parsed.revisionNotes,
        reviewedByUserId: session.user.id,
        reviewedAt: new Date(),
      },
      select: transferDetailSelect,
    });

    await createAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      tableName: "asset_transfers",
      recordId: updated.id,
      oldValue,
      newValue: updated,
    });

    revalidatePath(transferPath);
    revalidatePath(`${transferPath}/${id}`);

    return {
      success: true,
      message: "Revisi transfer berhasil diminta.",
      data: {
        id: updated.id,
        transferNumber: updated.transferNumber,
      },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function releaseTransferAsset(
  id: string,
  input: TransferSignatureInput,
): Promise<ActionResult<TransferMutationResult>> {
  try {
    const session = await assertPermission("transfers_sign");
    const parsed = transferSignatureSchema.parse(input);

    const result = await db.$transaction(async (tx) => {
      const releaseGuard = await tx.assetTransfer.findUniqueOrThrow({
        where: { id },
        select: {
          status: true,
          fromPicEmployee: {
            select: {
              userId: true,
            },
          },
        },
      });

      if (releaseGuard.status !== "APPROVED") {
        throw new Error("TRANSFER_INVALID_STATUS");
      }

      const canRelease = canUserReleaseTransfer({
        role: session.user.role,
        userId: session.user.id,
        fromPicUserId: releaseGuard.fromPicEmployee?.userId,
      });

      if (!canRelease) {
        throw new Error("TRANSFER_RELEASE_FORBIDDEN");
      }

      const oldValue = await tx.assetTransfer.findUniqueOrThrow({
        where: { id },
        select: transferDetailSelect,
      });

      await tx.assetTransferSignature.create({
        data: {
          transferId: id,
          signatureRole: "OLD_PIC",
          signerName: parsed.signerName,
          signerTitle: parsed.signerTitle,
          signatureImageUrl: parsed.signatureImageUrl,
          signedByUserId: session.user.id,
        },
      });

      const updated = await tx.assetTransfer.update({
        where: { id },
        data: {
          status: "RELEASED",
          releasedAt: new Date(),
        },
        select: transferDetailSelect,
      });

      return { oldValue, updated };
    });

    await createAuditLog({
      userId: session.user.id,
      action: "TRANSFER_RELEASE",
      tableName: "asset_transfers",
      recordId: result.updated.id,
      oldValue: result.oldValue,
      newValue: result.updated,
    });

    revalidatePath(transferPath);
    revalidatePath(`${transferPath}/${id}`);

    return {
      success: true,
      message: "Asset berhasil direlease oleh PIC lama.",
      data: {
        id: result.updated.id,
        transferNumber: result.updated.transferNumber,
      },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function receiveTransferAsset(
  id: string,
  input: TransferSignatureInput,
): Promise<ActionResult<TransferMutationResult>> {
  try {
    const session = await assertPermission("transfers_sign");
    const parsed = transferSignatureSchema.parse(input);

    const result = await db.$transaction(async (tx) => {
      const oldValue = await tx.assetTransfer.findUniqueOrThrow({
        where: { id },
        select: transferDetailSelect,
      });

      if (oldValue.status !== "RELEASED") {
        throw new Error("TRANSFER_INVALID_STATUS");
      }

      await tx.assetTransferSignature.create({
        data: {
          transferId: id,
          signatureRole: "NEW_PIC",
          signerName: parsed.signerName,
          signerTitle: parsed.signerTitle,
          signatureImageUrl: parsed.signatureImageUrl,
          signedByUserId: session.user.id,
        },
      });

      const updated = await tx.assetTransfer.update({
        where: { id },
        data: {
          status: "RECEIVED",
          receivedAt: new Date(),
        },
        select: transferDetailSelect,
      });

      return { oldValue, updated };
    });

    await createAuditLog({
      userId: session.user.id,
      action: "TRANSFER_RECEIVE",
      tableName: "asset_transfers",
      recordId: result.updated.id,
      oldValue: result.oldValue,
      newValue: result.updated,
    });

    revalidatePath(transferPath);
    revalidatePath(`${transferPath}/${id}`);

    return {
      success: true,
      message: "Asset berhasil diterima oleh PIC baru.",
      data: {
        id: result.updated.id,
        transferNumber: result.updated.transferNumber,
      },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

function createSecurePublicDocumentToken() {
  return randomBytes(32).toString("base64url");
}

async function createUniquePublicDocumentToken(
  tx: Prisma.TransactionClient | typeof db,
) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const token = createSecurePublicDocumentToken();

    const existing = await tx.transferPublicDocument.findUnique({
      where: { token },
      select: { id: true },
    });

    if (!existing) {
      return token;
    }
  }

  throw new Error("PUBLIC_DOCUMENT_NOT_READY");
}

async function ensureTransferPublicDocument(
  tx: Prisma.TransactionClient | typeof db,
  transferId: string,
) {
  const existing = await tx.transferPublicDocument.findUnique({
    where: { transferId },
    select: {
      id: true,
      transferId: true,
      token: true,
      revokedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (existing) {
    return existing;
  }

  const token = await createUniquePublicDocumentToken(tx);

  return tx.transferPublicDocument.create({
    data: {
      transferId,
      token,
    },
    select: {
      id: true,
      transferId: true,
      token: true,
      revokedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function completeTransfer(
  id: string,
): Promise<ActionResult<TransferMutationResult>> {
  try {
    const session = await assertPermission("transfers_review");

    const result = await db.$transaction(async (tx) => {
      const oldValue = await tx.assetTransfer.findUniqueOrThrow({
        where: { id },
        select: {
          ...transferDetailSelect,
          toBranchId: true,
          toDepartmentId: true,
          toLocationId: true,
          toPicEmployeeId: true,
        },
      });

      if (oldValue.status !== "RECEIVED") {
        throw new Error("TRANSFER_INVALID_STATUS");
      }

      if (!oldValue.toBranchId) {
        throw new Error("TRANSFER_DESTINATION_REQUIRED");
      }

      const fromBranchName = formatOrg(
        oldValue.fromBranch?.branchCode,
        oldValue.fromBranch?.name,
      );

      const toBranchName = formatOrg(
        oldValue.toBranch?.branchCode,
        oldValue.toBranch?.name,
      );

      const fromDepartmentName = formatOrg(
        oldValue.fromDepartment?.departmentCode,
        oldValue.fromDepartment?.name,
      );

      const toDepartmentName = formatOrg(
        oldValue.toDepartment?.departmentCode,
        oldValue.toDepartment?.name,
      );

      const fromLocationName = formatOrg(
        oldValue.fromLocation?.locationCode,
        oldValue.fromLocation?.name,
      );

      const toLocationName = formatOrg(
        oldValue.toLocation?.locationCode,
        oldValue.toLocation?.name,
      );

      const fromPicName = formatPerson(
        oldValue.fromPicEmployee?.employeeNumber,
        oldValue.fromPicEmployee?.name,
      );

      const toPicName = formatPerson(
        oldValue.toPicEmployee?.employeeNumber,
        oldValue.toPicEmployee?.name,
      );

      await tx.asset.update({
        where: { id: oldValue.assetId },
        data: {
          currentBranchId: oldValue.toBranchId,
          currentDepartmentId: oldValue.toDepartmentId,
          currentLocationId: oldValue.toLocationId,
          currentPicEmployeeId: oldValue.toPicEmployeeId,
          status: getFinalAssetStatus(oldValue.toPicEmployeeId),
        },
      });

      await tx.assetMovement.create({
        data: {
          assetId: oldValue.assetId,
          movementType: "TRANSFERRED",
          fromBranchName,
          toBranchName,
          fromDepartmentName,
          toDepartmentName,
          fromLocationName,
          toLocationName,
          fromPicName,
          toPicName,
          notes: `Transfer selesai: ${oldValue.transferNumber}`,
          transferId: oldValue.id,
          changedByUserId: session.user.id,
        },
      });

      const updated = await tx.assetTransfer.update({
        where: { id },
        data: {
          status: "COMPLETED",
          completedAt: new Date(),
        },
        select: transferDetailSelect,
      });

      const publicDocument = await ensureTransferPublicDocument(tx, id);

      return { oldValue, updated, publicDocument };
    });

    await createAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      tableName: "asset_transfers",
      recordId: result.updated.id,
      oldValue: result.oldValue,
      newValue: result.updated,
    });

    await createAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      tableName: "transfer_public_documents",
      recordId: result.publicDocument.id,
      newValue: result.publicDocument,
    });

    revalidatePath(transferPath);
    revalidatePath(`${transferPath}/${id}`);
    revalidatePath(`/assets/${result.updated.assetId}`);
    revalidatePath(`/documents/transfers/${result.publicDocument.token}`);

    return {
      success: true,
      message:
        "Transfer berhasil diselesaikan. Lokasi/PIC asset sudah diperbarui dan dokumen public sudah dibuat.",
      data: {
        id: result.updated.id,
        transferNumber: result.updated.transferNumber,
      },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function generateTransferPdfLog(
  id: string,
): Promise<ActionResult<TransferMutationResult>> {
  try {
    const session = await assertPermission("transfers_pdf");

    const result = await db.$transaction(async (tx) => {
      const transfer = await tx.assetTransfer.findUniqueOrThrow({
        where: { id },
        select: {
          id: true,
          transferNumber: true,
          status: true,
        },
      });

      if (transfer.status !== "COMPLETED") {
        throw new Error("TRANSFER_INVALID_STATUS");
      }

      const publicDocument = await ensureTransferPublicDocument(tx, id);

      return {
        transfer,
        publicDocument,
      };
    });

    await createAuditLog({
      userId: session.user.id,
      action: "GENERATE_PDF",
      tableName: "asset_transfers",
      recordId: result.transfer.id,
      newValue: {
        ...result.transfer,
        publicDocumentToken: result.publicDocument.token,
      },
    });

    revalidatePath(`${transferPath}/${id}`);
    revalidatePath(`${transferPath}/${id}/print`);
    revalidatePath(`/documents/transfers/${result.publicDocument.token}`);

    return {
      success: true,
      message: "Dokumen PDF siap dicetak.",
      data: {
        id: result.transfer.id,
        transferNumber: result.transfer.transferNumber,
      },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function getPublicTransferDocumentByToken(
  token: string,
): Promise<ActionResult<PublicTransferDocumentDetail>> {
  try {
    const trimmedToken = token.trim();

    if (!trimmedToken) {
      throw new Error("PUBLIC_DOCUMENT_TOKEN_REQUIRED");
    }

    const publicDocument = await db.transferPublicDocument.findUnique({
      where: { token: trimmedToken },
      select: {
        token: true,
        revokedAt: true,
        transfer: {
          select: {
            transferNumber: true,
            status: true,
            requestedAt: true,
            releasedAt: true,
            receivedAt: true,
            completedAt: true,
            asset: {
              select: {
                assetCode: true,
                name: true,
              },
            },
            fromBranch: {
              select: {
                branchCode: true,
                name: true,
              },
            },
            toBranch: {
              select: {
                branchCode: true,
                name: true,
              },
            },
            fromDepartment: {
              select: {
                departmentCode: true,
                name: true,
              },
            },
            toDepartment: {
              select: {
                departmentCode: true,
                name: true,
              },
            },
            signatures: {
              orderBy: {
                signedAt: "asc",
              },
              select: {
                signatureRole: true,
                signerName: true,
                signerTitle: true,
                signedAt: true,
              },
            },
          },
        },
      },
    });

    if (!publicDocument) {
      throw new Error("PUBLIC_DOCUMENT_NOT_FOUND");
    }

    if (publicDocument.revokedAt) {
      throw new Error("PUBLIC_DOCUMENT_REVOKED");
    }

    if (publicDocument.transfer.status !== "COMPLETED") {
      throw new Error("PUBLIC_DOCUMENT_NOT_READY");
    }

    return {
      success: true,
      message: "Dokumen berhasil diverifikasi.",
      data: {
        token: publicDocument.token,
        transferNumber: publicDocument.transfer.transferNumber,
        status: publicDocument.transfer.status,
        assetCode: publicDocument.transfer.asset.assetCode,
        assetName: publicDocument.transfer.asset.name,
        fromBranchName: formatOrg(
          publicDocument.transfer.fromBranch?.branchCode,
          publicDocument.transfer.fromBranch?.name,
        ),
        toBranchName: formatOrg(
          publicDocument.transfer.toBranch?.branchCode,
          publicDocument.transfer.toBranch?.name,
        ),
        fromDepartmentName: formatOrg(
          publicDocument.transfer.fromDepartment?.departmentCode,
          publicDocument.transfer.fromDepartment?.name,
        ),
        toDepartmentName: formatOrg(
          publicDocument.transfer.toDepartment?.departmentCode,
          publicDocument.transfer.toDepartment?.name,
        ),
        requestedAt: publicDocument.transfer.requestedAt.toISOString(),
        releasedAt: publicDocument.transfer.releasedAt?.toISOString() ?? null,
        receivedAt: publicDocument.transfer.receivedAt?.toISOString() ?? null,
        completedAt: publicDocument.transfer.completedAt?.toISOString() ?? null,
        signatures: publicDocument.transfer.signatures.map((signature) => ({
          signatureRole: signature.signatureRole,
          signerName: signature.signerName,
          signerTitle: signature.signerTitle,
          signedAt: signature.signedAt.toISOString(),
        })),
      },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}

export async function revokeTransferPublicDocument(
  transferId: string,
): Promise<ActionResult<TransferMutationResult>> {
  try {
    const session = await assertPermission("transfers_review");

    const transfer = await db.assetTransfer.findUniqueOrThrow({
      where: { id: transferId },
      select: {
        id: true,
        transferNumber: true,
        publicDocument: {
          select: {
            id: true,
            token: true,
            revokedAt: true,
          },
        },
      },
    });

    if (!transfer.publicDocument) {
      throw new Error("PUBLIC_DOCUMENT_NOT_FOUND");
    }

    const updated = await db.transferPublicDocument.update({
      where: {
        id: transfer.publicDocument.id,
      },
      data: {
        revokedAt: new Date(),
        revokedByUserId: session.user.id,
      },
    });

    await createAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      tableName: "transfer_public_documents",
      recordId: updated.id,
      oldValue: transfer.publicDocument,
      newValue: updated,
    });

    revalidatePath(`${transferPath}/${transferId}`);
    revalidatePath(`${transferPath}/${transferId}/print`);
    revalidatePath(`/documents/transfers/${updated.token}`);

    return {
      success: true,
      message: "Link public dokumen berhasil dinonaktifkan.",
      data: {
        id: transfer.id,
        transferNumber: transfer.transferNumber,
      },
    };
  } catch (error) {
    return {
      success: false,
      message: getActionErrorMessage(error),
    };
  }
}