import PageHeader from "@/components/layout/PageHeader";
import { hasPermission } from "@/features/auth/permissions";
import { getDashboardData } from "@/features/dashboard/actions";
import { DashboardClient } from "@/features/dashboard/components/DashboardClient";
import { requirePermission } from "@/lib/auth/require-permission";

export default async function DashboardPage() {
  const session = await requirePermission("dashboard_view");
  const data = await getDashboardData();

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Ringkasan kontrol asset, transfer, dan dokumen verifikasi public."
      />

      <DashboardClient
        data={data}
        quickActionPermissions={{
          canCreateAsset: hasPermission(session.user.role, "assets_manage"),
          canCreateTransfer: hasPermission(
            session.user.role,
            "transfers_create",
          ),
          canViewReports: hasPermission(session.user.role, "reports_view"),
        }}
      />
    </>
  );
}