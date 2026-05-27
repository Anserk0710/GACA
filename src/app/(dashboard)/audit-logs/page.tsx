import PageHeader from "@/components/layout/PageHeader";
import { AuditLogsClient } from "@/features/audit/AuditLogsClient";
import { getAuditLogs, getAuditLogTableOptions } from "@/features/audit/actions";
import { requirePermission } from "@/lib/auth/require-permission";

export default async function AuditLogsPage() {
  await requirePermission("audit_logs_view");

  const [initialData, tableOptions] = await Promise.all([
    getAuditLogs({
      page: 0,
      pageSize: 10,
      search: "",
      orderBy: "createdAt",
      order: "desc",
    }),
    getAuditLogTableOptions(),
  ]);

  return (
    <>
      <PageHeader
        title="Audit Logs"
        description="Monitoring seluruh aktivitas penting di sistem GACA. Halaman ini hanya dapat diakses oleh Super Admin."
      />

      <AuditLogsClient
        initialRows={initialData.rows}
        initialTotal={initialData.total}
        tableOptions={tableOptions}
      />
    </>
  );
}