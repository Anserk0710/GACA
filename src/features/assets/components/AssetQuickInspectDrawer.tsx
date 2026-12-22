"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Drawer, Grid, Image, Skeleton, App } from "antd";
import QRCode from "react-qr-code";
import { CopyIcon } from "@phosphor-icons/react/dist/csr/Copy";
import { MapPinIcon } from "@phosphor-icons/react/dist/csr/MapPin";
import { PackageIcon } from "@phosphor-icons/react/dist/csr/Package";
import { PencilSimpleIcon } from "@phosphor-icons/react/dist/csr/PencilSimple";
import { QrCodeIcon } from "@phosphor-icons/react/dist/csr/QrCode";
import { UserIcon } from "@phosphor-icons/react/dist/csr/User";

import { formatCurrency } from "@/features/assets/valuation";
import { getAssetDetail, type AssetDetail } from "@/features/assets/actions";
import {
  AssetConditionChip,
  AssetStatusChip,
} from "@/features/assets/components/AssetChips";
import {
  generateAssetQr,
  getAssetQr,
  type AssetQrData,
} from "@/features/qr/actions";
import styles from "./assets.module.css";

type AssetQuickInspectDrawerProps = {
  assetId: string | null;
  canManage: boolean;
  onClose: () => void;
};

const MOVEMENT_LABELS: Record<string, string> = {
  CREATED: "Aset dibuat",
  ASSIGNED: "Serah terima PIC",
  TRANSFERRED: "Mutasi aset",
  RETURNED: "Pengembalian aset",
  LOST_FOUND: "Laporan hilang / temu",
  DISPOSED: "Penghapusan / arsip",
  CONDITION_CHANGED: "Perubahan kondisi",
  MAINTENANCE: "Perawatan / servis",
};

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
  }).format(new Date(value));
}

export function AssetQuickInspectDrawer({
  assetId,
  canManage,
  onClose,
}: AssetQuickInspectDrawerProps) {
  const router = useRouter();
  const screens = Grid.useBreakpoint();
  const { message } = App.useApp();
  const isMobile = screens.sm === false;

  const [detail, setDetail] = useState<AssetDetail | null>(null);
  const [qr, setQr] = useState<AssetQrData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isGeneratingQr, startQrTransition] = useTransition();

  useEffect(() => {
    if (!assetId) return;
    let active = true;

    void (async () => {
      setLoading(true);
      setError("");
      setDetail(null);
      setQr(null);

      try {
        const [assetResult, qrResult] = await Promise.all([
          getAssetDetail(assetId),
          getAssetQr(assetId),
        ]);

        if (!active) return;

        if (!assetResult) {
          setError("Data aset tidak ditemukan.");
          setLoading(false);
          return;
        }

        setDetail(assetResult);
        setQr(qrResult.success ? (qrResult.data ?? null) : null);
      } catch {
        if (!active) return;
        setError("Gagal memuat ringkasan aset.");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [assetId]);

  async function handleCopyQr() {
    if (!qr) return;
    try {
      await navigator.clipboard.writeText(qr.qrValue);
      message.success("Tautan QR disalin");
    } catch {
      message.error("Gagal menyalin tautan QR");
    }
  }

  function handleGenerateQr() {
    if (!assetId) return;
    startQrTransition(async () => {
      const result = await generateAssetQr(assetId);
      if (!result.success || !result.data) {
        message.error(result.message || "QR Code gagal dibuat");
        return;
      }
      setQr(result.data);
      message.success("Kode QR berhasil dibuat");
    });
  }

  const primaryPhoto =
    detail?.photos.find((photo) => photo.isPrimary) ?? detail?.photos[0] ?? null;

  const recentMovements = detail?.movements.slice(0, 3) ?? [];

  return (
    <Drawer
      open={Boolean(assetId)}
      placement="right"
      size={isMobile ? "100%" : 440}
      onClose={onClose}
      title={
        <div className={styles.drawerTitle}>
          <span className={styles.drawerCode}>
            {detail?.assetCode ?? "Inspeksi aset"}
          </span>
          <span className={styles.drawerName}>
            {detail?.name ?? "Memuat detail"}
          </span>
        </div>
      }
      footer={
        detail ? (
          <div className={styles.drawerFooter}>
            <Button
              type="primary"
              style={{ flex: 1 }}
              onClick={() => {
                onClose();
                router.push(`/assets/${detail.id}`);
              }}
            >
              Lihat detail lengkap
            </Button>
            {canManage && (
              <Button
                icon={<PencilSimpleIcon size={16} aria-hidden="true" />}
                onClick={() => {
                  onClose();
                  router.push(`/assets/${detail.id}/edit`);
                }}
              >
                Edit
              </Button>
            )}
          </div>
        ) : null
      }
    >
      {loading ? (
        <Skeleton active paragraph={{ rows: 8 }} />
      ) : error ? (
        <Alert type="error" title={error} showIcon />
      ) : detail ? (
        <div className={styles.drawerBody}>
          <div className={styles.drawerBadges}>
            <AssetStatusChip status={detail.status} />
            <AssetConditionChip condition={detail.condition} />
          </div>

          <div className={styles.drawerVisualPair}>
            <div className={styles.drawerPhotoBox}>
              {primaryPhoto?.publicUrl ? (
                <Image
                  src={primaryPhoto.publicUrl}
                  alt={detail.name}
                  preview={{ mask: "Perbesar" }}
                />
              ) : (
                <>
                  <PackageIcon size={28} aria-hidden="true" />
                  <span>Belum ada foto</span>
                </>
              )}
            </div>

            <div className={styles.drawerQrBox}>
              {qr ? (
                <>
                  <QRCode value={qr.qrValue} size={84} />
                  <Button
                    type="link"
                    size="small"
                    icon={<CopyIcon size={14} aria-hidden="true" />}
                    onClick={handleCopyQr}
                  >
                    Salin QR
                  </Button>
                </>
              ) : (
                <>
                  <QrCodeIcon size={26} aria-hidden="true" />
                  <span>QR belum ada</span>
                  {canManage && (
                    <Button
                      size="small"
                      loading={isGeneratingQr}
                      onClick={handleGenerateQr}
                    >
                      Buat QR
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>

          <section className={styles.drawerSection}>
            <div className={styles.drawerSectionTitle}>
              Spesifikasi dan identitas
            </div>
            <div className={styles.drawerSpecList}>
              <div className={styles.drawerSpecRow}>
                <span className={styles.drawerSpecLabel}>Klasifikasi</span>
                <span className={styles.drawerSpecValue}>
                  {detail.categoryName} · {detail.typeName}
                </span>
              </div>
              <div className={styles.drawerSpecRow}>
                <span className={styles.drawerSpecLabel}>Merek / model</span>
                <span className={styles.drawerSpecValue}>
                  {[detail.brand, detail.model].filter(Boolean).join(" · ") ||
                    "—"}
                </span>
              </div>
              <div className={styles.drawerSpecRow}>
                <span className={styles.drawerSpecLabel}>Jumlah unit</span>
                <span className={styles.drawerSpecValue}>{detail.quantity}</span>
              </div>
              <div className={styles.drawerSpecRow}>
                <span className={styles.drawerSpecLabel}>Nomor seri</span>
                <span className={styles.drawerSpecValue}>
                  {detail.serialNumber || "—"}
                </span>
              </div>
            </div>
          </section>

          <section className={styles.drawerSection}>
            <div className={styles.drawerSectionTitle}>
              Penempatan dan penanggung jawab
            </div>
            <div className={styles.drawerPlacementCard}>
              <div className={styles.drawerPlacementRow}>
                <span className={styles.drawerIconTile} aria-hidden="true">
                  <MapPinIcon size={16} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>
                    {detail.currentBranchCode} · {detail.currentBranchName}
                  </div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {[detail.currentLocationName, detail.currentDepartmentName]
                      .filter(Boolean)
                      .join(" · ") || "Lokasi belum ditentukan"}
                  </div>
                </div>
              </div>

              <div className={styles.drawerPlacementRow}>
                <span className={styles.drawerIconTile} aria-hidden="true">
                  <UserIcon size={16} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>
                    {detail.currentPicName || "Belum ditetapkan"}
                  </div>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {detail.currentPicEmployeeNumber ||
                      "Tersedia di unit penyimpanan"}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className={styles.drawerSection}>
            <div className={styles.drawerSectionTitle}>
              Pembelian dan garansi
            </div>
            <div className={styles.drawerPurchaseGrid}>
              <div className={styles.drawerMiniStat}>
                <div className={styles.drawerMiniLabel}>Harga per unit</div>
                <div className={styles.drawerMiniValue}>
                  {formatCurrency(
                    detail.purchase?.purchasePrice,
                    detail.purchase?.currency,
                  )}
                </div>
              </div>
              <div className={styles.drawerMiniStat}>
                <div className={styles.drawerMiniLabel}>Akhir garansi</div>
                <div className={styles.drawerMiniValue}>
                  {formatDate(detail.purchase?.warrantyEndDate)}
                </div>
              </div>
            </div>
            <div className="muted" style={{ fontSize: 12 }}>
              Pemasok: {detail.purchase?.supplierName || "—"} · Beli{" "}
              {formatDate(detail.purchase?.purchaseDate)}
            </div>
          </section>

          <section className={styles.drawerSection}>
            <div className={styles.drawerSectionTitle}>
              Riwayat mutasi terakhir
            </div>
            {recentMovements.length === 0 ? (
              <div className="muted" style={{ fontSize: 13 }}>
                Belum ada riwayat mutasi tercatat.
              </div>
            ) : (
              <div className={styles.drawerTimeline}>
                {recentMovements.map((movement, index) => (
                  <div key={movement.id} className={styles.drawerTimelineItem}>
                    <span
                      className={`${styles.drawerTimelineDot} ${
                        index === 0 ? styles.drawerTimelineDotActive : ""
                      }`}
                      aria-hidden="true"
                    />
                    <div style={{ fontWeight: 600, fontSize: 13 }}>
                      {MOVEMENT_LABELS[movement.movementType] ??
                        movement.movementType}
                    </div>
                    {movement.notes && (
                      <div className="muted" style={{ fontSize: 12 }}>
                        {movement.notes}
                      </div>
                    )}
                    <div className="muted" style={{ fontSize: 12 }}>
                      {formatDate(movement.createdAt)}
                      {movement.changedByName
                        ? ` · ${movement.changedByName}`
                        : ""}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}
    </Drawer>
  );
}
