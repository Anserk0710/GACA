import Link from "next/link";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr/ArrowLeft";

import { AssetForm } from "@/features/assets/components/AssetForm";
import styles from "@/features/assets/components/asset-form.module.css";
import { getAssetFormOptions } from "@/features/assets/options/actions";
import { requirePermission } from "@/lib/auth/require-permission";

export default async function CreateAssetPage() {
  await requirePermission("assets_manage");

  const options = await getAssetFormOptions();

  return (
    <div className={styles.pageWrap}>
      <header className={styles.pageHeader}>
        <nav aria-label="Breadcrumb" className={styles.breadcrumbRow}>
          <Link href="/assets" className={styles.breadcrumbLink}>
            Daftar Aset
          </Link>
          <span aria-hidden="true">/</span>
          <span className={styles.breadcrumbCurrent}>Tambah Aset</span>
        </nav>

        <div className={styles.headerTitleRow}>
          <div className={styles.headerMain}>
            <Link
              href="/assets"
              className={styles.backBtn}
              aria-label="Kembali ke daftar aset"
            >
              <ArrowLeftIcon size={18} />
            </Link>
            <div className={styles.headerText}>
              <h1>Tambah Aset</h1>
              <p className={styles.headerDesc}>
                Kode aset dibuat otomatis dari kombinasi cabang, kategori, tipe
                aset, dan tahun pendaftaran.
              </p>
            </div>
          </div>
        </div>
      </header>

      <AssetForm mode="create" options={options} />
    </div>
  );
}
