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
        title="Tambah Asset"
        description="Buat asset baru dengan kode otomatis berdasarkan cabang, kategori, type, dan tahun."
      />

      <AssetForm mode="create" options={options} />
    </>
  );
}