import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";

import { getAssetDetail } from "@/features/assets/actions";
import { AssetForm } from "@/features/assets/components/AssetForm";
import styles from "@/features/assets/components/asset-form.module.css";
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
    quantity: asset.quantity,
    depreciationRate: asset.purchase?.depreciationRate ?? "",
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
    <div className={styles.pageWrap}>
      <header className={styles.pageHeader}>
        <nav aria-label="Breadcrumb" className={styles.breadcrumbRow}>
          <Link href="/assets" className={styles.breadcrumbLink}>
            Daftar Aset
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/assets/${asset.id}`}
            className={styles.breadcrumbLink}
          >
            {asset.assetCode}
          </Link>
          <span aria-hidden="true">/</span>
          <span className={styles.breadcrumbCurrent}>Edit Aset</span>
        </nav>

        <div className={styles.headerTitleRow}>
          <div className={styles.headerMain}>
            <Link
              href={`/assets/${asset.id}`}
              className={styles.backBtn}
              aria-label="Kembali ke detail aset"
            >
              <ArrowLeftIcon size={18} />
            </Link>
            <div className={styles.headerText}>
              <h1>Edit Aset</h1>
              <p className={styles.headerDesc}>{asset.name}</p>
            </div>
          </div>
          <span className={styles.headerCodeBadge}>{asset.assetCode}</span>
        </div>
      </header>

      <AssetForm
        mode="edit"
        assetId={asset.id}
        updatedAt={asset.updatedAt}
        assetCode={asset.assetCode}
        defaultValues={defaultValues}
        options={options}
      />
    </div>
  );
}
