import { hasPermission } from "@/features/auth/permissions";
import { getAssets, getAssetSummary } from "@/features/assets/actions";
import { AssetsClient } from "@/features/assets/components/AssetsClient";
import { getAssetFormOptions } from "@/features/assets/options/actions";
import {
  assetListQuerySchema,
  type AssetListQueryInput,
} from "@/features/assets/schemas";
import { requirePermission } from "@/lib/auth/require-permission";

type AssetsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AssetsPage({ searchParams }: AssetsPageProps) {
  const session = await requirePermission("assets_view_all");
  const rawParams = await searchParams;

  const canManage = hasPermission(session.user.role, "assets_manage");
  const canExport = hasPermission(session.user.role, "reports_view");

  const locationIds = [rawParams.locationId ?? []].flat().map((id) => id.trim()).filter(Boolean);
  const parsedResult = assetListQuerySchema.safeParse({
    page: firstParam(rawParams.page) ?? 0,
    pageSize: firstParam(rawParams.pageSize) ?? 10,
    search: firstParam(rawParams.search) ?? "",
    orderBy: firstParam(rawParams.orderBy) ?? "createdAt",
    order: firstParam(rawParams.order) ?? "desc",
    branchId: firstParam(rawParams.branchId) ?? "",
    locationIds: [...new Set(locationIds)],
    categoryId: firstParam(rawParams.categoryId) ?? "",
    typeId: firstParam(rawParams.typeId) ?? "",
    status: firstParam(rawParams.status) ?? "",
    condition: firstParam(rawParams.condition) ?? "",
    needsAttention: firstParam(rawParams.needsAttention) ?? false,
  });

  const initialQuery: {
    page: number;
    pageSize: number;
    search: string;
    orderBy: string;
    order: "asc" | "desc";
    branchId: string;
    locationIds: string[];
    categoryId: string;
    typeId: string;
    status: AssetListQueryInput["status"];
    condition: AssetListQueryInput["condition"];
    needsAttention: boolean;
  } = parsedResult.success
    ? {
        page: parsedResult.data.page,
        pageSize: parsedResult.data.pageSize,
        search: parsedResult.data.search,
        orderBy: parsedResult.data.orderBy ?? "createdAt",
        order: parsedResult.data.order,
        branchId: parsedResult.data.branchId ?? "",
        locationIds: parsedResult.data.locationIds,
        categoryId: parsedResult.data.categoryId ?? "",
        typeId: parsedResult.data.typeId ?? "",
        status: parsedResult.data.status ?? "",
        condition: parsedResult.data.condition ?? "",
        needsAttention: parsedResult.data.needsAttention,
      }
    : {
        page: 0,
        pageSize: 10,
        search: "",
        orderBy: "createdAt",
        order: "desc",
        branchId: "",
        locationIds: [],
        categoryId: "",
        typeId: "",
        status: "",
        condition: "",
        needsAttention: false,
      };

  const [initialData, initialSummary, options] = await Promise.all([
    getAssets(initialQuery),
    getAssetSummary(),
    getAssetFormOptions(),
  ]);

  return (
    <AssetsClient
      initialRows={initialData.rows}
      initialTotal={initialData.total}
      initialSummary={initialSummary}
      initialQuery={initialQuery}
      options={options}
      role={session.user.role}
      canManage={canManage}
      canExport={canExport}
    />
  );
}
