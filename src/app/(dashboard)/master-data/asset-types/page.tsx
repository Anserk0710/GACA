import PageHeader from "@/components/layout/PageHeader";
import { requirePermission } from "@/lib/auth/require-permission";
import { hasPermission } from "@/features/auth/permissions";
import { getAssetTypes } from "@/features/master-data/asset-types/actions";
import { AssetTypesClient } from "@/features/master-data/asset-types/AssetTypesClient";
import { getAssetCategoryOptions } from "@/features/master-data/options/actions";

export default async function AssetTypesPage() {
    const session = await requirePermission("master_data_view");

    const canManage = hasPermission(session.user.role, "master_data_manage");

    const [initialData, categoryOptions] = await Promise.all([
        getAssetTypes({
            page: 0,
            pageSize: 10,
            search: "",
            orderBy: "typeCode",
            order: "asc",
        }),
        getAssetCategoryOptions(),
    ]);

    return (
        <>
            <PageHeader
                title="Type Asset"
                description="Kelola master type asset berdasarkan kategori, misalnya MNTR, LPTP, CHER, TABC, CAR, dan MCYC."
            />

            <AssetTypesClient
                initialRows={initialData.rows}
                initialTotal={initialData.total}
                categoryOptions={categoryOptions}
                canManage={canManage}
            />
        </>
    )
}