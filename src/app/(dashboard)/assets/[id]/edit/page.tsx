import { notFound } from "next/navigation";

import PageHeader from "@/components/layout/PageHeader";
import { getAssetDetail } from "@/features/assets/actions";
import { AssetForm } from "@/features/assets/components/AssetForm";
import { getAssetFormOptions } from "@/features/assets/options/actions";
import type { AssetFormInput } from "@/features/assets/schemas";
import { requirePermission } from "@/lib/auth/require-permission";

type EditAssetPageProps = {
  params: Promise<{
    id: string;
  }>;
};

function toDateInput(value: string | null) {
  if (!value) return "";
  return value.slice(0, 10);
}

export default async function EditAssetPage({ params }: EditAssetPageProps) {
  const { id } = await params;

  await requirePermission("assets_manage");

  const [asset, options] = await Promise.all([
    getAssetDetail(id),
    getAssetFormOptions(),
  ]);

  if (!asset) {
    notFound();
  }

  const defaultValues: AssetFormInput = {
    name: asset.name,
    brand: asset.brand ?? "",
    model: asset.model ?? "",
    serialNumber: asset.serialNumber ?? "",
    description: asset.description ?? "",

    status: asset.status,
    condition: asset.condition,

    categoryId: asset.categoryId,
    typeId: asset.typeId,
    currentBranchId: asset.currentBranchId,
    currentDepartmentId: asset.currentDepartmentId ?? "",
    currentLocationId: asset.currentLocationId ?? "",
    currentPicEmployeeId: asset.currentPicEmployeeId ?? "",

    purchaseDate: toDateInput(asset.purchase?.purchaseDate ?? null),
    supplierName: asset.purchase?.supplierName ?? "",
    invoiceNumber: asset.purchase?.invoiceNumber ?? "",
    purchasePrice: asset.purchase?.purchasePrice ?? "",
    currency: asset.purchase?.currency ?? "IDR",
    warrantyStartDate: toDateInput(asset.purchase?.warrantyStartDate ?? null),
    warrantyEndDate: toDateInput(asset.purchase?.warrantyEndDate ?? null),
    purchaseNotes: asset.purchase?.notes ?? "",
  };

  return (
    <>
      <PageHeader
        title="Edit Asset"
        description={`${asset.assetCode} - ${asset.name}`}
      />

      <AssetForm
        mode="edit"
        assetId={asset.id}
        defaultValues={defaultValues}
        options={options}
      />
    </>
  );
}