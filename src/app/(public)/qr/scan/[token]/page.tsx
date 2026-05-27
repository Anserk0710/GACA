import { redirect } from "next/navigation";

import PageHeader from "@/components/layout/PageHeader";
import { InvalidQrState } from "@/features/qr/components/InvalidQrState";
import { resolveAssetQrToken } from "@/features/qr/actions";
import { extractAssetQrToken } from "@/features/qr/utils";
import { requirePermission } from "@/lib/auth/require-permission";

type QrScanTokenPageProps = {
  params: Promise<{
    token: string;
  }>;
};

export default async function QrScanTokenPage({ params }: QrScanTokenPageProps) {
  await requirePermission("assets_view_all");

  const { token } = await params;
  const decodedToken = extractAssetQrToken(decodeURIComponent(token));

  const result = await resolveAssetQrToken(decodedToken);

  if (!result.success) {
    return (
      <>
        <PageHeader
          title="QR Asset Tidak Valid"
          description="QR Code asset tidak dapat diverifikasi."
        />

        <InvalidQrState message={result.message} />
      </>
    );
  }

  redirect(`/public/assets/${encodeURIComponent(decodedToken)}`);
}