import PageHeader from "@/components/layout/PageHeader";
import { AssetForm } from "@/features/assets/components/AssetForm";
import { getAssetFormOptions } from "@/features/assets/options/actions";
import { requirePermission } from "@/lib/auth/require-permission";

export default async function CreateAssetPage() {
  await requirePermission("assets_manage");

  const options = await getAssetFormOptions();

  return (
    <>
      <PageHeader
        title="Tambah aset"
        description="Kode aset dibuat otomatis dari cabang, kategori, tipe, dan tahun."
      />

      <AssetForm mode="create" options={options} />
    </>
  );
}