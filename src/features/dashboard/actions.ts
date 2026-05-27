"use server";

import {
  AssetStatus,
  TransferStatus
} from "@/generated/prisma/client";
import { assertPermission } from "@/lib/auth/assert-permission";
import { db } from "@/lib/prisma/db";

const activeTransferStatuses: TransferStatus[] = [
  "REQUESTED",
  "UNDER_REVIEW",
  "REVISION_REQUESTED",
  "APPROVED",
  "RELEASED",
  "RECEIVED",
];

const reviewQueueStatuses: TransferStatus[] = [
  "REQUESTED",
  "UNDER_REVIEW",
  "REVISION_REQUESTED",
];

const assetStatusOrder: AssetStatus[] = [
  "DRAFT",
  "AVAILABLE",
  "IN_USE",
  "IN_TRANSFER",
  "UNDER_MAINTENANCE",
  "BROKEN",
  "LOST",
  "DISPOSED",
  "ARCHIVED",
];

const transferStatusOrder: TransferStatus[] = [
  "REQUESTED",
  "UNDER_REVIEW",
  "REVISION_REQUESTED",
  "APPROVED",
  "REJECTED",
  "RELEASED",
  "RECEIVED",
  "COMPLETED",
  "CANCELLED",
];

export type DashboardChartItem = {
  key: string;
  label: string;
  value: number;
};

export type DashboardRecentTransfer = {
  id: string;
  transferNumber: string;
  assetCode: string;
  assetName: string;
  status: TransferStatus;
  requestedByName: string;
  requestedAt: string;
};

export type DashboardRecentPublicDocument = {
  id: string;
  transferId: string;
  token: string;
  transferNumber: string;
  assetCode: string;
  assetName: string;
  status: "ACTIVE" | "REVOKED";
  createdAt: string;
  revokedAt: string | null;
};

export type DashboardData = {
  summary: {
    totalAssets: number;
    inUseAssets: number;
    inTransferAssets: number;
    activeTransfers: number;
  };
  transferQueue: {
    pendingReview: number;
    waitingRelease: number;
    waitingReceive: number;
    readyComplete: number;
  };
  assetWarning: {
    broken: number;
    lost: number;
    maintenance: number;
  };
  publicDocumentSummary: {
    active: number;
    revoked: number;
  };
  charts: {
    assetByStatus: DashboardChartItem[];
    transferByStatus: DashboardChartItem[];
  };
  recentTransfers: DashboardRecentTransfer[];
  recentPublicDocuments: DashboardRecentPublicDocument[];
};

const assetStatusLabels: Record<AssetStatus, string> = {
  DRAFT: "Draft",
  AVAILABLE: "Available",
  IN_USE: "In Use",
  IN_TRANSFER: "In Transfer",
  UNDER_MAINTENANCE: "Maintenance",
  BROKEN: "Broken",
  LOST: "Lost",
  DISPOSED: "Disposed",
  ARCHIVED: "Archived",
};

const transferStatusLabels: Record<TransferStatus, string> = {
  REQUESTED: "Requested",
  UNDER_REVIEW: "Review",
  REVISION_REQUESTED: "Revision",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  RELEASED: "Released",
  RECEIVED: "Received",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

type AssetStatusGroup = {
  status: AssetStatus;
  _count: {
    _all: number;
  };
};

function buildAssetStatusChart(
  groups: AssetStatusGroup[],
): DashboardChartItem[] {
  const countMap = new Map(
    groups.map((group) => [group.status, group._count._all] as const),
  );

  return assetStatusOrder
    .map((status) => ({
      key: status,
      label: assetStatusLabels[status],
      value: countMap.get(status) ?? 0,
    }))
    .filter((item) => item.value > 0);
}

type TransferStatusGroup = {
  status: TransferStatus;
  _count: {
    _all: number;
  };
};

function buildTransferStatusChart(
  groups: TransferStatusGroup[],
): DashboardChartItem[] {
  const countMap = new Map(
    groups.map((group) => [group.status, group._count._all] as const),
  );

  return transferStatusOrder
    .map((status) => ({
      key: status,
      label: transferStatusLabels[status],
      value: countMap.get(status) ?? 0,
    }))
    .filter((item) => item.value > 0);
}

export async function getDashboardData(): Promise<DashboardData> {
  await assertPermission("dashboard_view");

  const [
    totalAssets,
    inUseAssets,
    inTransferAssets,
    activeTransfers,
    pendingReview,
    waitingRelease,
    waitingReceive,
    readyComplete,
    brokenAssets,
    lostAssets,
    maintenanceAssets,
    activePublicDocuments,
    revokedPublicDocuments,
    assetStatusGroups,
    transferStatusGroups,
    recentTransfers,
    recentPublicDocuments,
  ] = await Promise.all([
    db.asset.count(),

    db.asset.count({
      where: {
        status: "IN_USE",
      },
    }),

    db.asset.count({
      where: {
        status: "IN_TRANSFER",
      },
    }),

    db.assetTransfer.count({
      where: {
        status: {
          in: activeTransferStatuses,
        },
      },
    }),

    db.assetTransfer.count({
      where: {
        status: {
          in: reviewQueueStatuses,
        },
      },
    }),

    db.assetTransfer.count({
      where: {
        status: "APPROVED",
      },
    }),

    db.assetTransfer.count({
      where: {
        status: "RELEASED",
      },
    }),

    db.assetTransfer.count({
      where: {
        status: "RECEIVED",
      },
    }),

    db.asset.count({
      where: {
        status: "BROKEN",
      },
    }),

    db.asset.count({
      where: {
        status: "LOST",
      },
    }),

    db.asset.count({
      where: {
        status: "UNDER_MAINTENANCE",
      },
    }),

    db.transferPublicDocument.count({
      where: {
        revokedAt: null,
        transfer: {
          is: {
            status: "COMPLETED",
          },
        },
      },
    }),

    db.transferPublicDocument.count({
      where: {
        revokedAt: {
          not: null,
        },
      },
    }),

    db.asset.groupBy({
      by: ["status"],
      _count: {
        _all: true,
      },
    }),

    db.assetTransfer.groupBy({
      by: ["status"],
      _count: {
        _all: true,
      },
    }),

    db.assetTransfer.findMany({
      take: 5,
      orderBy: {
        requestedAt: "desc",
      },
      select: {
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
        requestedByUser: {
          select: {
            name: true,
          },
        },
      },
    }),

    db.transferPublicDocument.findMany({
      take: 5,
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        token: true,
        createdAt: true,
        revokedAt: true,
        transfer: {
          select: {
            id: true,
            transferNumber: true,
            asset: {
              select: {
                assetCode: true,
                name: true,
              },
            },
          },
        },
      },
    }),
  ]);

  return {
    summary: {
      totalAssets,
      inUseAssets,
      inTransferAssets,
      activeTransfers,
    },
    transferQueue: {
      pendingReview,
      waitingRelease,
      waitingReceive,
      readyComplete,
    },
    assetWarning: {
      broken: brokenAssets,
      lost: lostAssets,
      maintenance: maintenanceAssets,
    },
    publicDocumentSummary: {
      active: activePublicDocuments,
      revoked: revokedPublicDocuments,
    },
    charts: {
      assetByStatus: buildAssetStatusChart(assetStatusGroups),
      transferByStatus: buildTransferStatusChart(transferStatusGroups),
    },
    recentTransfers: recentTransfers.map((transfer) => ({
      id: transfer.id,
      transferNumber: transfer.transferNumber,
      assetCode: transfer.asset.assetCode,
      assetName: transfer.asset.name,
      status: transfer.status,
      requestedByName: transfer.requestedByUser.name,
      requestedAt: transfer.requestedAt.toISOString(),
    })),
    recentPublicDocuments: recentPublicDocuments.map((document) => ({
      id: document.id,
      transferId: document.transfer.id,
      token: document.token,
      transferNumber: document.transfer.transferNumber,
      assetCode: document.transfer.asset.assetCode,
      assetName: document.transfer.asset.name,
      status: document.revokedAt ? "REVOKED" : "ACTIVE",
      createdAt: document.createdAt.toISOString(),
      revokedAt: document.revokedAt?.toISOString() ?? null,
    })),
  };
}