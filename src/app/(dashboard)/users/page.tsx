import PageHeader from "@/components/layout/PageHeader";
import { requirePermission } from "@/lib/auth/require-permission";
import { hasPermission } from "@/features/auth/permissions";
import { getUsers } from "@/features/users/actions";
import { UsersClient } from "@/features/users/UsersClient";

export default async function UsersPage() {
  const session = await requirePermission("users_view");

  const canManage = hasPermission(session.user.role, "users_manage");

  const initialData = await getUsers({
    page: 0,
    pageSize: 10,
    search: "",
    orderBy: "name",
    order: "asc",
  });

  return (
    <>
      <PageHeader
        title="User Management"
        description="Kelola akun login, role, dan status user aplikasi GACA."
      />

      <UsersClient
        initialRows={initialData.rows}
        initialTotal={initialData.total}
        canManage={canManage}
      />
    </>
  );
}
