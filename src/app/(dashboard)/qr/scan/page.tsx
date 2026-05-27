import PageHeader from "@/components/layout/PageHeader";
import { QrScannerClient } from "@/features/qr/components/QrScannerClient";
import { requirePermission } from "@/lib/auth/require-permission";

export default async function QrScanPage() {
  await requirePermission("assets_view_all");

  return (
    <>
      <PageHeader
        title="Scan QR Asset"
        description="Scan QR label asset untuk membuka detail asset secara aman."
      />

      <QrScannerClient />
    </>
  );
}