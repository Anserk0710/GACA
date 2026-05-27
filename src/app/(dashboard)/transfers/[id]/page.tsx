import { notFound } from "next/navigation";

import PageHeader from "@/components/layout/PageHeader";
import { hasPermission } from "@/features/auth/permissions";
import {
  canCurrentUserReleaseTransfer,
  getTransferDetail,
} from "@/features/transfers/actions";
import { TransferDetailClient } from "@/features/transfers/components/TransferDetailClient";
import { requirePermission } from "@/lib/auth/require-permission";

type TransferDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function TransferDetailPage({
  params,
}: TransferDetailPageProps) {
  const { id } = await params;

  const session = await requirePermission("transfers_view_all");

  const transfer = await getTransferDetail(id);

  if (!transfer) {
    notFound();
  }

  const canRelease = await canCurrentUserReleaseTransfer(id);
  const canReceive = hasPermission(session.user.role, "transfers_sign");

  return (
    <>
      <PageHeader
        title="Detail Transfer Asset"
        description={`${transfer.transferNumber} - ${transfer.assetCode}`}
      />

      <TransferDetailClient
        transfer={transfer}
        canReview={hasPermission(session.user.role, "transfers_review")}
        canRelease={canRelease}
        canReceive={canReceive}
        canPdf={hasPermission(session.user.role, "transfers_pdf")}
      />
    </>
  );
}