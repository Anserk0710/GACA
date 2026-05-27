import PageHeader from "@/components/layout/PageHeader";
import { hasPermission } from "@/features/auth/permissions";
import { getTransfers } from "@/features/transfers/actions";
import { TransfersClient } from "@/features/transfers/components/TransfersClient";
import { requirePermission } from "@/lib/auth/require-permission";

export default async function TransfersPage() {
  const session = await requirePermission("transfers_view_all");

  const canCreate = hasPermission(session.user.role, "transfers_create");

  const initialData = await getTransfers({
    page: 0,
    pageSize: 10,
    search: "",
    orderBy: "requestedAt",
    order: "desc",
    status: "",
  });

  return (
    <>
      <PageHeader
        title="Transfer Asset"
        description="Kelola request, approval, release, receive, dan serah-terima asset."
      />

      <TransfersClient
        initialRows={initialData.rows}
        initialTotal={initialData.total}
        canCreate={canCreate}
      />
    </>
  );
}