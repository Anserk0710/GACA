import PageHeader from "@/components/layout/PageHeader";
import { hasPermission } from "@/features/auth/permissions";
import { AssetsClient } from "@/features/assets/components/AssetsClient";
import { getAssets } from "@/features/assets/actions";
import { getAssetFormOptions } from "@/features/assets/options/actions";
import { requirePermission } from "@/lib/auth/require-permission";

export default async function AssetsPage() {
  const session = await requirePermission("assets_view_all");

  const canManage = hasPermission(session.user.role, "assets_manage");

  const [initialData, options] = await Promise.all([
    getAssets({
      page: 0,
      pageSize: 10,
      search: "",
      orderBy: "createdAt",
      order: "desc",
      branchId: "",
      categoryId: "",
      typeId: "",
      status: "",
      condition: "",
    }),
    getAssetFormOptions(),
  ]);

  return (
    <>
      <PageHeader
        title="Asset"
        description="Kelola asset inti, kode asset otomatis, lokasi, PIC, status, kondisi, dokumen, foto, dan histori."
      />

      <AssetsClient
        initialRows={initialData.rows}
        initialTotal={initialData.total}
        options={options}
        canManage={canManage}
      />
    </>
  );
}