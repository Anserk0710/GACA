import PageHeader from "@/components/layout/PageHeader";
import { requirePermission } from "@/lib/auth/require-permission";
import { hasPermission } from "@/features/auth/permissions";
import { getBranches } from "@/features/master-data/branches/actions";
import { BranchesClient } from "@/features/master-data/branches/BranchesClient";

export default async function BranchesPage() {
  const session = await requirePermission("master_data_view");

  const canManage = hasPermission(session.user.role, "master_data_manage");

  const initialData = await getBranches({
    page: 0,
    pageSize: 10,
    search: "",
    orderBy: "name",
    order: "asc",
  });

  return (
    <>
      <PageHeader
        title="Cabang"
        description="Kelola kode, alamat, dan kontak cabang."
      />

      <BranchesClient
        initialRows={initialData.rows}
        initialTotal={initialData.total}
        canManage={canManage}
      />
    </>
  )
}