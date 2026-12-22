import PageHeader from "@/components/layout/PageHeader";
import { AssetReports } from "@/features/reports/AssetReports";
import { requirePermission } from "@/lib/auth/require-permission";
import { getAssetReport } from "@/features/reports/actions";

export default async function AssetReportsPage() {
  const session = await requirePermission("reports_view");
  const rows = await getAssetReport();
  return (
    <>
      <PageHeader
        title="Laporan aset"
        description="Laporan inventaris dan nilai perolehan aset."
      />
      <AssetReports assets={rows} role={session.user.role} />
    </>
  );
}
