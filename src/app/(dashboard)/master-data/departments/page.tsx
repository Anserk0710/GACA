import PageHeader from "@/components/layout/PageHeader";
import { requirePermission } from "@/lib/auth/require-permission";
import { hasPermission } from "@/features/auth/permissions";
import { getDepartments } from "@/features/master-data/departments/actions";
import { DepartmentsClient } from "@/features/master-data/departments/DepartmentsClient";
import { getBranchOptions } from "@/features/master-data/options/actions";

export default async function DepartmentsPage() {
  const session = await requirePermission("master_data_view");

  const canManage = hasPermission(session.user.role, "master_data_manage");

  const [initialData, branchOptions] = await Promise.all([
    getDepartments({
      page: 0,
      pageSize: 10,
      search: "",
      orderBy: "departmentCode",
      order: "asc",
    }),
    getBranchOptions(),
  ]);

  return (
    <>
      <PageHeader
        title="Department"
        description="Kelola master department per cabang."
      />

      <DepartmentsClient
        initialRows={initialData.rows}
        initialTotal={initialData.total}
        branchOptions={branchOptions}
        canManage={canManage}
      />
    </>
  );
}