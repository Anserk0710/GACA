import PageHeader from "@/components/layout/PageHeader";
import { requirePermission } from "@/lib/auth/require-permission";
import { hasPermission } from "@/features/auth/permissions";
import { batchHistory } from "@/features/reports/actions";
import { BatchHistory } from "@/features/reports/BatchHistory";

export default async function Batches({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { user } = await requirePermission("assets_batch_history");
  const raw = Number((await searchParams).page);
  const page = Number.isSafeInteger(raw) && raw > 0 ? raw : 1;
  return (
    <>
      <PageHeader
        title="Riwayat batch"
        description="Periksa perubahan dan unduh laporan kesalahan. Admin dapat melakukan rollback dalam 30 hari."
      />
      <BatchHistory
        history={await batchHistory(page)}
        page={page}
        canUndo={hasPermission(user.role, "assets_rollback")}
      />
    </>
  );
}
