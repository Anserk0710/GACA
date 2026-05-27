import PageHeader from "@/components/layout/PageHeader";
import { requirePermission } from "@/lib/auth/require-permission";
import { hasPermission } from "@/features/auth/permissions";
import { getAssetCategories } from "@/features/master-data/asset-categories/actions";
import { AssetCategoriesClient } from "@/features/master-data/asset-categories/AssetCategoriesClient";

export default async function AssetCategoriesPage() {
    const session = await requirePermission("master_data_view");

    const canManage = hasPermission(session.user.role, "master_data_manage");

    const initialData = await getAssetCategories({
        page: 0,
        pageSize: 10,
        search: "",
        orderBy: "categoryCode",
        order: "asc",
    });

    return (
        <>
            <PageHeader
                title="Kategori Asset"
                description="Kelola master kategori asset seperti elektronik, furniture, APAR, dan kendaraan."
            />

            <AssetCategoriesClient
                initialRows={initialData.rows}
                initialTotal={initialData.total}
                canManage={canManage}
            />
        </>
    )
}