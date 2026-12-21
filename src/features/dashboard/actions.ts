"use server";

import {
  formatAssetCondition,
  formatAssetStatus,
} from "@/features/assets/utils/asset-labels";
import { assertPermission } from "@/lib/auth/assert-permission";
import { db } from "@/lib/prisma/db";

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;

export async function getDashboardData() {
  await assertPermission("dashboard_view");
  const [statuses, conditions, branches, categories] = await Promise.all([
    db.asset.groupBy({ by: ["status"], _count: true }),
    db.asset.groupBy({ by: ["condition"], _count: true }),
    db.branch.findMany({
      select: {
        branchCode: true,
        name: true,
        _count: { select: { currentAssets: true } },
      },
      orderBy: { name: "asc" },
    }),
    db.assetCategory.findMany({
      select: {
        categoryCode: true,
        name: true,
        _count: { select: { assets: true } },
      },
      orderBy: { name: "asc" },
    }),
  ]);
  const counts = Object.fromEntries(statuses.map((s) => [s.status, s._count]));
  const maintenance = counts.UNDER_MAINTENANCE ?? 0;
  const broken = counts.BROKEN ?? 0;
  const lost = counts.LOST ?? 0;
  return {
    summary: {
      totalAssets: statuses.reduce((sum, s) => sum + s._count, 0),
      inUseAssets: counts.IN_USE ?? 0,
      available: counts.AVAILABLE ?? 0,
      warnings: broken + lost + maintenance,
      warningBreakdown: {
        maintenance,
        broken,
        lost,
      },
    },
    charts: {
      assetByStatus: statuses.map((s) => ({
        key: s.status,
        label: formatAssetStatus(s.status),
        value: s._count,
      })),
      conditions: conditions.map((c) => ({
        key: c.condition,
        label: formatAssetCondition(c.condition),
        value: c._count,
      })),
      branches: branches.map((b) => ({
        key: b.branchCode,
        code: b.branchCode,
        name: b.name,
        label: b.branchCode + " · " + b.name,
        value: b._count.currentAssets,
      })),
      categories: categories.map((c) => ({
        key: c.categoryCode,
        code: c.categoryCode,
        name: c.name,
        label: c.categoryCode + " · " + c.name,
        value: c._count.assets,
      })),
    },
  };
}
