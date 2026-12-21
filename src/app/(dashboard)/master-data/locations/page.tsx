import PageHeader from "@/components/layout/PageHeader";
import { requirePermission } from "@/lib/auth/require-permission";
import { hasPermission } from "@/features/auth/permissions";
import { getLocations } from "@/features/master-data/locations/actions";
import { LocationsClient } from "@/features/master-data/locations/LocationsClient";
import { getBranchOptions } from "@/features/master-data/options/actions";

export default async function LocationsPage() {
  const session = await requirePermission("master_data_view");

  const canManage = hasPermission(session.user.role, "master_data_manage");

  const [initialData, branchOptions] = await Promise.all([
    getLocations({
      page: 0,
      pageSize: 10,
      search: "",
      orderBy: "locationCode",
      order: "asc",
    }),
    getBranchOptions(),
  ]);

  return (
    <>
      <PageHeader
        title="Lokasi"
        description="Kelola lokasi penyimpanan aset di setiap cabang."
      />

      <LocationsClient
        initialRows={initialData.rows}
        initialTotal={initialData.total}
        branchOptions={branchOptions}
        canManage={canManage}
      />
    </>
  );
}