import { hasPermission } from "@/features/auth/permissions";
import { getDashboardData } from "@/features/dashboard/actions";
import { DashboardClient } from "@/features/dashboard/components/DashboardClient";
import { requirePermission } from "@/lib/auth/require-permission";

export default async function DashboardPage() {
  const session = await requirePermission("dashboard_view");
  const data = await getDashboardData();

  return (
    <DashboardClient
      data={data}
      quickActionPermissions={{
        canCreateAsset: hasPermission(session.user.role, "assets_manage"),
        canScan: hasPermission(session.user.role, "assets_view_all"),
        canViewReports: hasPermission(session.user.role, "reports_view"),
      }}
    />
  );
}
