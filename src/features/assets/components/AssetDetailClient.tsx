"use client";
import {
  App,
  Alert,
  Button,
  Card,
  Checkbox,
  Empty,
  Image,
  Input,
  Select,
  Table,
  Tabs,
  Tag,
  Timeline,
  Upload,
  type UploadFile,
} from "antd";
import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/csr/ArrowSquareOut";
import { UploadSimpleIcon } from "@phosphor-icons/react/dist/csr/UploadSimple";
import { PencilSimpleIcon } from "@phosphor-icons/react/dist/csr/PencilSimple";
import { StarIcon } from "@phosphor-icons/react/dist/csr/Star";
import { TrashIcon } from "@phosphor-icons/react/dist/csr/Trash";
import { formatCurrency, valuation } from "@/features/assets/valuation";
import { Field } from "@/components/form/Field";

import { type FormEvent, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AssetQrPanel } from "@/features/qr/components/AssetQrPanel";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  deleteAssetDocument,
  deleteAssetPhoto,
  setPrimaryAssetPhoto,
  uploadAssetDocument,
  uploadAssetPhoto,
  type AssetDetail,
} from "@/features/assets/actions";
import { assetDocumentTypeOptions, attachmentLimitMiB } from "@/features/assets/schemas";
import {
  AssetConditionChip,
  AssetStatusChip,
} from "@/features/assets/components/AssetChips";

type AssetDetailClientProps = {
  asset: AssetDetail;
  canManage: boolean;
};

function formatDate(value: string | null) {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
  }).format(new Date(value));
}

function formatDateTime(value: string | null) {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatBytes(value: number | null) {
  if (!value) return "-";

  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;

  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function isEmptyInfoValue(value: React.ReactNode) {
  return value === null || value === undefined || value === "";
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={{ overflowWrap: "anywhere" }}>
      <div className="muted">{label}</div>
      <strong>{isEmptyInfoValue(value) ? "—" : value}</strong>
    </div>
  );
}

function AttachmentForm({
  photo,
  busy,
  onUpload,
}: {
  photo: boolean;
  busy: boolean;
  onUpload: (data: FormData, reset: () => void) => void;
}) {
  const { message } = App.useApp();
  const limit = attachmentLimitMiB[photo ? "photos" : "documents"];
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [isPrimary, setIsPrimary] = useState(false);
  const [doctype, setDoctype] = useState("ASSET_DOCUMENT");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = files[0]?.originFileObj;
    if (!file || busy) return;
    if (file.size > limit * 1024 * 1024) {
      message.error(`Ukuran ${photo ? "foto" : "dokumen"} maksimal ${limit} MiB.`);
      return;
    }
    const form = event.currentTarget;
    const data = new FormData(form);
    data.set("file", file);
    if (!photo) data.set("documentType", doctype);
    onUpload(data, () => {
      setFiles([]);
      setIsPrimary(false);
      setDoctype("ASSET_DOCUMENT");
      form.reset();
    });
  }
  return (
    <Card title={photo ? "Unggah foto" : "Unggah dokumen"}>
      <form className="stack" onSubmit={submit}>
        {!photo && (
          <div className="fields">
            <Field label="Judul dokumen" id="title" required>
              <Input name="title" id="title" required disabled={busy} />
            </Field>
            <Field label="Tipe dokumen" id="documentType">
              <Select
                id="documentType"
                options={assetDocumentTypeOptions}
                value={doctype}
                onChange={setDoctype}
                disabled={busy}
              />
            </Field>
            <div className="wide">
              <Field label="Catatan" id="notes">
                <Input.TextArea
                  name="notes"
                  id="notes"
                  rows={2}
                  disabled={busy}
                />
              </Field>
            </div>
          </div>
        )}
        <Upload.Dragger
          maxCount={1}
          disabled={busy}
          accept={
            photo
              ? "image/jpeg,image/png,image/webp"
              : "application/pdf,image/jpeg,image/png"
          }
          beforeUpload={() => false}
          fileList={files}
          onChange={({ fileList }) => setFiles(fileList)}
        >
          <UploadSimpleIcon size={24} color="var(--navy)" />
          <p>Pilih atau letakkan berkas di sini</p>
          <small className="muted">
            {photo ? "JPG, PNG, WebP" : "PDF, JPG, PNG"} · Maksimal {limit} MiB
          </small>
        </Upload.Dragger>
        <div className="actions">
          {photo && (
            <Checkbox
              name="isPrimary"
              checked={isPrimary}
              onChange={(event) => setIsPrimary(event.target.checked)}
              disabled={busy}
            >
              Jadikan foto utama
            </Checkbox>
          )}
          <Button
            htmlType="submit"
            type="primary"
            disabled={!files.length}
            loading={busy}
          >
            Unggah {photo ? "foto" : "dokumen"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

export function AssetDetailClient({
  asset,
  canManage,
}: AssetDetailClientProps) {
  const router = useRouter();
  const purchase = asset.purchase;
  const values = valuation(asset.quantity, purchase?.purchasePrice, purchase?.depreciationRate, purchase?.purchaseDate);
  const money = (value: string) => formatCurrency(value, purchase?.currency ?? "IDR");

  const [isPending, startTransition] = useTransition();

  const [photoToDelete, setPhotoToDelete] = useState<string | null>(null);
  const [documentToDelete, setDocumentToDelete] = useState<string | null>(null);

  const { message } = App.useApp();
  function runAction(
    callback: () => Promise<{ success: boolean; message: string }>,
  ) {
    startTransition(async () => {
      const result = await callback().catch(() => ({
        success: false,
        message: "Permintaan gagal. Periksa koneksi dan muat ulang untuk memeriksa hasilnya.",
      }));

      if (!result.success) {
        message.error(result.message);
        return;
      }

      message.success(result.message);
      router.refresh();
    });
  }

  function upload(photo: boolean, data: FormData, reset: () => void) {
    runAction(async () => {
      const result = photo
        ? await uploadAssetPhoto(asset.id, data)
        : await uploadAssetDocument(asset.id, data);
      if (result.success) reset();
      return result;
    });
  }
  return (
    <div className="stack">
      <div className="panel toolbar">
        <div>
          <h2 className="asset-code">{asset.assetCode}</h2>
          <p>{asset.name}</p>
        </div>
        <div className="row">
          <AssetStatusChip status={asset.status} />
          <AssetConditionChip condition={asset.condition} />
          {asset.categoryCode === "APR" && !["ARCHIVED", "DISPOSED"].includes(asset.status) && (
            <Button href={"/apar/" + asset.id}>Detail APAR</Button>
          )}
          <Tag>
            {asset.categoryCode} / {asset.typeCode}
          </Tag>
          {canManage && (
            <Button
              type="primary"
              icon={<PencilSimpleIcon size={18} />}
              onClick={() => router.push("/assets/" + asset.id + "/edit")}
            >
              Edit aset
            </Button>
          )}
        </div>
      </div>
      <Tabs
        destroyOnHidden
        items={[
          {
            key: "info",
            label: "Ringkasan",
            children: (
              <div className="stack">
                <Card title="Informasi aset">
                  <div className="fields">
                    <InfoRow label="Nama aset" value={asset.name} />
                    <InfoRow label="Kode aset" value={asset.assetCode} />
                    <InfoRow label="Merek" value={asset.brand} />
                    <InfoRow label="Model" value={asset.model} />
                    <InfoRow label="Jumlah unit" value={asset.quantity} />
                    <InfoRow label="Nomor seri" value={asset.serialNumber} />
                    <InfoRow
                      label="Kategori dan tipe"
                      value={`${asset.categoryCode} - ${asset.categoryName} / ${asset.typeCode} - ${asset.typeName}`}
                    />
                    <InfoRow
                      label="Status"
                      value={<AssetStatusChip status={asset.status} />}
                    />
                    <InfoRow
                      label="Kondisi"
                      value={<AssetConditionChip condition={asset.condition} />}
                    />
                    <InfoRow label="Deskripsi" value={asset.description} />
                  </div>
                </Card>

                <Card title="Lokasi dan PIC saat ini">
                  <div className="fields">
                    <InfoRow
                      label="Cabang"
                      value={`${asset.currentBranchCode} - ${asset.currentBranchName}`}
                    />
                    <InfoRow
                      label="Departemen"
                      value={
                        asset.currentDepartmentCode
                          ? `${asset.currentDepartmentCode} - ${asset.currentDepartmentName}`
                          : "-"
                      }
                    />
                    <InfoRow
                      label="Lokasi"
                      value={
                        asset.currentLocationCode
                          ? `${asset.currentLocationCode} - ${asset.currentLocationName}`
                          : "-"
                      }
                    />
                    <InfoRow
                      label="PIC"
                      value={
                        asset.currentPicEmployeeNumber
                          ? `${asset.currentPicEmployeeNumber} - ${asset.currentPicName}`
                          : asset.currentPicName
                      }
                    />
                    <InfoRow
                      label="Dibuat"
                      value={formatDateTime(asset.createdAt)}
                    />
                    <InfoRow
                      label="Terakhir diubah"
                      value={formatDateTime(asset.updatedAt)}
                    />
                  </div>
                </Card>
              </div>
            ),
          },
          {
            key: "purchase",
            label: "Pembelian",
            children: (
              <Card title="Pembelian">
                {asset.purchase ? (
                  <div className="fields">
                    <InfoRow
                      label="Tanggal pembelian"
                      value={formatDate(asset.purchase.purchaseDate)}
                    />
                    <InfoRow
                      label="Pemasok"
                      value={asset.purchase.supplierName}
                    />
                    <InfoRow
                      label="Nomor faktur"
                      value={asset.purchase.invoiceNumber}
                    />
                    <InfoRow
                      label="Harga per unit"
                      value={formatCurrency(
                        asset.purchase.purchasePrice,
                        asset.purchase.currency,
                      )}
                    />
                    <InfoRow
                      label="Awal garansi"
                      value={formatDate(asset.purchase.warrantyStartDate)}
                    />
                    <InfoRow
                      label="Akhir garansi"
                      value={formatDate(asset.purchase.warrantyEndDate)}
                    />
                    <InfoRow label="Catatan" value={asset.purchase.notes} />
                    {values && <>
                      <InfoRow label="Total pembelian" value={money(values.total)} />
                      <InfoRow label="Nilai buku saat ini" value={money(values.book)} />
                    </>}
                  </div>
                ) : (
                  <Alert type="info" title="Data pembelian belum tersedia." />
                )}
                {values && Number(purchase?.depreciationRate) > 0 && (
                  <Table
                    title={() => "Jadwal penyusutan · " + purchase?.depreciationRate + "% per tahun dari total pembelian"}
                    rowKey="date"
                    size="small"
                    scroll={{ x: 480 }}
                    pagination={{ hideOnSinglePage: true, pageSize: 10 }}
                    dataSource={values.schedule()}
                    columns={[
                      { title: "Tanggal", dataIndex: "date", render: formatDate },
                      { title: "Penyusutan", dataIndex: "depreciation", align: "right", render: money },
                      { title: "Nilai buku", dataIndex: "book", align: "right", render: money },
                    ]}
                  />
                )}
              </Card>
            ),
          },
          {
            key: "photos",
            label: "Foto (" + asset.photos.length + ")",
            children: (
              <div className="stack">
                {canManage && (
                  <AttachmentForm
                    photo
                    busy={isPending}
                    onUpload={(data, reset) => upload(true, data, reset)}
                  />
                )}
                {!asset.photos.length ? (
                  <Empty description="Belum ada foto" />
                ) : (
                  <Image.PreviewGroup>
                    <div className="fields">
                      {asset.photos.map((p) => (
                        <Card key={p.id}>
                          <div className="stack">
                            {p.publicUrl && (
                              <Image
                                src={p.publicUrl}
                                alt={p.fileName}
                                height={220}
                                style={{ objectFit: "contain" }}
                              />
                            )}
                            <div style={{ overflowWrap: "anywhere" }}>
                              {p.isPrimary && (
                                <Tag
                                  icon={<StarIcon weight="fill" />}
                                  color="processing"
                                >
                                  Utama
                                </Tag>
                              )}{" "}
                              {p.fileName}
                            </div>
                            <small className="muted">
                              {formatBytes(p.sizeBytes)} ·{" "}
                              {formatDateTime(p.createdAt)}
                            </small>
                            {canManage && (
                              <div className="row">
                                <Button
                                  disabled={p.isPrimary || isPending}
                                  onClick={() =>
                                    runAction(() =>
                                      setPrimaryAssetPhoto(asset.id, p.id),
                                    )
                                  }
                                >
                                  Jadikan utama
                                </Button>
                                <Button
                                  danger
                                  icon={<TrashIcon size={18} />}
                                  disabled={isPending}
                                  onClick={() => setPhotoToDelete(p.id)}
                                >
                                  Hapus
                                </Button>
                              </div>
                            )}
                          </div>
                        </Card>
                      ))}
                    </div>
                  </Image.PreviewGroup>
                )}
              </div>
            ),
          },
          {
            key: "documents",
            label: "Dokumen (" + asset.documents.length + ")",
            children: (
              <div className="stack">
                {canManage && (
                  <AttachmentForm
                    photo={false}
                    busy={isPending}
                    onUpload={(data, reset) => upload(false, data, reset)}
                  />
                )}
                <Table
                  rowKey="id"
                  scroll={{ x: 980 }}
                  pagination={false}
                  dataSource={asset.documents}
                  columns={[
                    {
                      title: "Judul",
                      render: (_, doc) => (
                        <div>
                          {doc.title}
                          <p className="muted">{doc.notes}</p>
                        </div>
                      ),
                    },
                    { title: "Tipe", dataIndex: "documentType" },
                    { title: "Berkas", dataIndex: "fileName" },
                    {
                      title: "Ukuran",
                      render: (_, doc) => formatBytes(doc.sizeBytes),
                    },
                    {
                      title: "Diunggah",
                      render: (_, doc) => formatDateTime(doc.createdAt),
                    },
                    {
                      title: "Aksi",
                      width: 164,
                      render: (_, doc) => (
                        <div className="row">
                          {doc.publicUrl && (
                            <Button
                              href={doc.publicUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              icon={<ArrowSquareOutIcon size={18} />}
                            >
                              Buka
                            </Button>
                          )}
                          {canManage && (
                            <Button
                              danger
                              aria-label={"Hapus " + doc.title}
                              icon={<TrashIcon size={18} />}
                              disabled={isPending}
                              onClick={() => setDocumentToDelete(doc.id)}
                            />
                          )}
                        </div>
                      ),
                    },
                  ]}
                />
              </div>
            ),
          },
          {
            key: "history",
            label: "Riwayat",
            children: (
              <Card>
                {asset.movements.length ? (
                  <Timeline
                    items={asset.movements.map((m) => ({
                      key: m.id,
                      content: (
                        <div className="stack">
                          <div>
                            <strong>{m.movementType}</strong> ·{" "}
                            {formatDateTime(m.createdAt)} ·{" "}
                            {m.changedByName ?? "—"}
                          </div>
                          <div className="fields">
                            {(["from", "to"] as const).map((side) => (
                              <div key={side}>
                                <h3>{side === "from" ? "Dari" : "Ke"}</h3>
                                <p>
                                  Cabang ·{" "}
                                  {side === "from"
                                    ? (m.fromBranchName ?? "—")
                                    : (m.toBranchName ?? "—")}
                                </p>
                                <p>
                                  Departemen ·{" "}
                                  {side === "from"
                                    ? (m.fromDepartmentName ?? "—")
                                    : (m.toDepartmentName ?? "—")}
                                </p>
                                <p>
                                  Lokasi ·{" "}
                                  {side === "from"
                                    ? (m.fromLocationName ?? "—")
                                    : (m.toLocationName ?? "—")}
                                </p>
                                <p>
                                  PIC ·{" "}
                                  {side === "from"
                                    ? (m.fromPicName ?? "—")
                                    : (m.toPicName ?? "—")}
                                </p>
                              </div>
                            ))}
                          </div>
                          <p>{m.notes}</p>
                        </div>
                      ),
                    }))}
                  />
                ) : (
                  <Empty description="Belum ada riwayat perpindahan" />
                )}
              </Card>
            ),
          },
          {
            key: "qr",
            label: "Kode QR",
            children: (
              <AssetQrPanel
                assetId={asset.id}
                assetCode={asset.assetCode}
                assetName={asset.name}
                departmentName={asset.currentDepartmentName}
                canManage={canManage}
              />
            ),
          },
        ]}
      />
      <ConfirmDialog
        open={Boolean(photoToDelete)}
        title="Hapus foto aset?"
        description="File foto akan dihapus dari database dan folder upload lokal."
        confirmText="Hapus"
        loading={isPending}
        onClose={() => setPhotoToDelete(null)}
        onConfirm={() => {
          if (!photoToDelete) return;

          const deletedId = photoToDelete;
          setPhotoToDelete(null);

          runAction(() => deleteAssetPhoto(asset.id, deletedId));
        }}
      />

      <ConfirmDialog
        open={Boolean(documentToDelete)}
        title="Hapus dokumen aset?"
        description="File dokumen akan dihapus dari database dan folder upload lokal."
        confirmText="Hapus"
        loading={isPending}
        onClose={() => setDocumentToDelete(null)}
        onConfirm={() => {
          if (!documentToDelete) return;

          const deletedId = documentToDelete;
          setDocumentToDelete(null);

          runAction(() => deleteAssetDocument(asset.id, deletedId));
        }}
      />
    </div>
  );
}
