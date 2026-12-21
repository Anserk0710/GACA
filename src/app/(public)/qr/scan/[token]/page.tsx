import { redirect } from "next/navigation";

import { InvalidQrState } from "@/features/qr/components/InvalidQrState";
import { resolveAssetQrToken } from "@/features/qr/actions";
import { extractAssetQrToken } from "@/features/qr/utils";
import { requirePermission } from "@/lib/auth/require-permission";

type QrScanTokenPageProps = {
  params: Promise<{
    token: string;
  }>;
};

export default async function QrScanTokenPage({
  params,
}: QrScanTokenPageProps) {
  await requirePermission("assets_view_all");

  const { token } = await params;
  const decodedToken = extractAssetQrToken(decodeURIComponent(token));

  const result = await resolveAssetQrToken(decodedToken);

  if (!result.success) {
    return (
      <main className="workspace">
        <InvalidQrState message={result.message} />
      </main>
    );
  }

  redirect(`/public/assets/${encodeURIComponent(decodedToken)}`);
}
