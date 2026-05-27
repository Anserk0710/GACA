import { notFound } from "next/navigation";

import PageHeader from "@/components/layout/PageHeader";
import { getAssetDetail } from "@/features/assets/actions";
import { AssetDetailClient } from "@/features/assets/components/AssetDetailClient";
import { hasPermission } from "@/features/auth/permissions";
import { requirePermission } from "@/lib/auth/require-permission";

type AssetDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function AssetDetailPage({ params }: AssetDetailPageProps) {
  const { id } = await params;

  const session = await requirePermission("assets_view_all");
  const canManage = hasPermission(session.user.role, "assets_manage");

  const asset = await getAssetDetail(id);

  if (!asset) {
    notFound();
  }

  return (
    <>
      <PageHeader
        title="Detail Asset"
        description="Lihat informasi asset, pembelian, foto, dokumen, dan histori pergerakan."
      />

      <AssetDetailClient asset={asset} canManage={canManage} />
    </>
  );
}