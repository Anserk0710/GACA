"use server";

import {
  formatAssetCondition,
  formatAssetStatus,
} from "@/features/assets/utils/asset-labels";
import { cents, valuation } from "@/features/assets/valuation";
import { assertPermission } from "@/lib/auth/assert-permission";
import { db } from "@/lib/prisma/db";

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;

type GroupAccumulator = {
  key: string;
  code: string;
  name: string;
  label: string;
  acquisition: bigint;
  depreciation: bigint;
  bookValue: bigint;
};

type CurrencyAccumulator = {
  currency: string;
  valuedAssets: number;
  fullyDepreciated: number;
  acquisition: bigint;
  depreciation: bigint;
  bookValue: bigint;
  annualDepreciation: bigint;
  branches: Map<string, GroupAccumulator>;
  categories: Map<string, GroupAccumulator>;
};

const toAmount = (value: bigint) => Number(value) / 100;

export async function getDashboardData() {
  await assertPermission("dashboard_view");
  const [statuses, conditions, branches, categories, purchasedAssets] =
    await Promise.all([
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
      db.asset.findMany({
        where: { purchase: { isNot: null } },
        select: {
          quantity: true,
          currentBranch: { select: { branchCode: true, name: true } },
          category: { select: { categoryCode: true, name: true } },
          purchase: {
            select: {
              purchaseDate: true,
              purchasePrice: true,
              depreciationRate: true,
              currency: true,
            },
          },
        },
      }),
    ]);

  const currencyMap = new Map<string, CurrencyAccumulator>();
  let totalValuedAssets = 0;

  for (const asset of purchasedAssets) {
    const purchase = asset.purchase;
    if (!purchase) continue;
    const unitPrice = purchase.purchasePrice?.toFixed(2) ?? "";
    const rate = purchase.depreciationRate?.toString() ?? "";
    const date = purchase.purchaseDate
      ? purchase.purchaseDate.toISOString().slice(0, 10)
      : "";
    const values = valuation(asset.quantity, unitPrice, rate, date);
    if (!values) continue;

    totalValuedAssets += 1;
    const currency = (purchase.currency || "IDR").trim().toUpperCase() || "IDR";
    let bucket = currencyMap.get(currency);
    if (!bucket) {
      bucket = {
        currency,
        valuedAssets: 0,
        fullyDepreciated: 0,
        acquisition: BigInt(0),
        depreciation: BigInt(0),
        bookValue: BigInt(0),
        annualDepreciation: BigInt(0),
        branches: new Map(),
        categories: new Map(),
      };
      currencyMap.set(currency, bucket);
    }

    const acq = cents(values.total);
    const book = cents(values.book);
    const dep = acq - book;
    const annual = cents(values.annual);
    const effectiveAnnual = book > BigInt(0) ? (annual < book ? annual : book) : BigInt(0);

    bucket.valuedAssets += 1;
    if (book === BigInt(0)) bucket.fullyDepreciated += 1;
    bucket.acquisition += acq;
    bucket.depreciation += dep;
    bucket.bookValue += book;
    bucket.annualDepreciation += effectiveAnnual;

    const bCode = asset.currentBranch.branchCode;
    const bName = asset.currentBranch.name;
    let bAcc = bucket.branches.get(bCode);
    if (!bAcc) {
      bAcc = {
        key: bCode,
        code: bCode,
        name: bName,
        label: bCode + " · " + bName,
        acquisition: BigInt(0),
        depreciation: BigInt(0),
        bookValue: BigInt(0),
      };
      bucket.branches.set(bCode, bAcc);
    }
    bAcc.acquisition += acq;
    bAcc.depreciation += dep;
    bAcc.bookValue += book;

    const cCode = asset.category.categoryCode;
    const cName = asset.category.name;
    let cAcc = bucket.categories.get(cCode);
    if (!cAcc) {
      cAcc = {
        key: cCode,
        code: cCode,
        name: cName,
        label: cCode + " · " + cName,
        acquisition: BigInt(0),
        depreciation: BigInt(0),
        bookValue: BigInt(0),
      };
      bucket.categories.set(cCode, cAcc);
    }
    cAcc.acquisition += acq;
    cAcc.depreciation += dep;
    cAcc.bookValue += book;
  }

  const currencies = [...currencyMap.values()]
    .sort((a, b) => {
      if (a.currency === "IDR") return -1;
      if (b.currency === "IDR") return 1;
      return a.currency.localeCompare(b.currency);
    })
    .map((bucket) => ({
      currency: bucket.currency,
      valuedAssets: bucket.valuedAssets,
      fullyDepreciated: bucket.fullyDepreciated,
      acquisition: toAmount(bucket.acquisition),
      depreciation: toAmount(bucket.depreciation),
      bookValue: toAmount(bucket.bookValue),
      annualDepreciation: toAmount(bucket.annualDepreciation),
      branches: [...bucket.branches.values()]
        .sort((a, b) =>
          b.acquisition > a.acquisition ? 1 : b.acquisition < a.acquisition ? -1 : 0,
        )
        .map((g) => ({
          key: g.key,
          code: g.code,
          name: g.name,
          label: g.label,
          acquisition: toAmount(g.acquisition),
          depreciation: toAmount(g.depreciation),
          bookValue: toAmount(g.bookValue),
        })),
      categories: [...bucket.categories.values()]
        .sort((a, b) =>
          b.acquisition > a.acquisition ? 1 : b.acquisition < a.acquisition ? -1 : 0,
        )
        .map((g) => ({
          key: g.key,
          code: g.code,
          name: g.name,
          label: g.label,
          acquisition: toAmount(g.acquisition),
          depreciation: toAmount(g.depreciation),
          bookValue: toAmount(g.bookValue),
        })),
    }));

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
    valuation: {
      valuedAssets: totalValuedAssets,
      currencies,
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
