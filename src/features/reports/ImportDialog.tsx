"use client";
import { Alert, Button, Checkbox, Modal, Spin, Table, Tag, Upload } from "antd";
import { UploadSimpleIcon } from "@phosphor-icons/react/dist/csr/UploadSimple";
import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/csr/DownloadSimple";

import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  assetStatusOptions,
  assetConditionOptions,
} from "@/features/assets/schemas";
import { importAssets } from "./actions";
import {
  keys,
  downloadExcel,
  headers,
  columns,
  limit,
  readExcel,
  template,
  type ImportRow,
} from "./excel";

import type { Result } from "./import-assets";

type Preview = ImportRow & Result & { selected: boolean };
export function ImportDialog({ close }: { close: () => void }) {
  const [rows, setRows] = useState<Preview[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  const chosen = rows.filter((r) => r.selected);
  const failed = rows.filter((r) => r.state === "Gagal");
  const updates = chosen.filter((r) => r.target).length;
  async function load(file: File) {
    setRows([]);
    setError("");
    setBusy(true);
    try {
      if (!/\.xlsx$/i.test(file.name) || file.size > 5 * 1024 * 1024)
        throw new Error("Pilih file .xlsx hingga 5 MB.");
      const data = await readExcel(await file.arrayBuffer());
      const result = await importAssets(data);
      setRows(
        data.map((r, i) => ({
          ...r,
          ...result[i],
          values: { ...r.values, ...result[i].codes },
          selected: result[i].state === "Valid",
        })),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal membaca berkas Excel.");
    } finally {
      setBusy(false);
    }
  }
  function toggle(row: Preview) {
    const serial = row.values.serialNumber?.toUpperCase();
    setRows(
      rows.map((r) => {
        if (r === row) return { ...r, selected: !r.selected };
        if (
          serial &&
          !row.selected &&
          serial === r.values.serialNumber?.toUpperCase()
        )
          return { ...r, selected: false };
        return r;
      }),
    );
  }
  async function commit() {
    setBusy(true);
    setError("");
    try {
      const results = await importAssets(
        chosen.map(({ line, values, target }) => ({ line, values, target })),
        true,
      );
      const byLine = new Map(results.map((r) => [r.line, r]));
      setRows(rows.map((row) => ({ ...row, ...byLine.get(row.line) })));
    } catch {
      setError(
        "Hasil belum dapat dipastikan. Periksa daftar aset sebelum mengimpor ulang, terutama aset tanpa nomor seri.",
      );
    } finally {
      setDone(true);
      setConfirm(false);
      setBusy(false);
    }
  }
  async function download(action: () => Promise<void>) {
    try {
      await action();
    } catch {
      setError("Gagal mengunduh Excel. Silakan coba lagi.");
    }
  }
  return (
    <Modal
      open
      title={done ? "Hasil impor aset" : "Impor aset"}
      width={1100}
      onCancel={busy ? undefined : close}
      closable={!busy}
      footer={null}
    >
      <div className="stack">
        {!done && (
          <>
            <p>
              Isi lembar Aset sesuai contoh. Nama aset, cabang, kategori, dan
              tipe wajib diisi. Kode aset dibuat otomatis. Master Data baru
              dibuat saat konfirmasi, menggunakan kode dari file atau kode
              otomatis.
            </p>
            <details>
              <summary>Panduan kolom Excel</summary>
              <p>
                Tanggal YYYY-MM-DD. Harga tanpa pemisah ribuan. Gunakan titik
                untuk desimal. Status{" "}
                {assetStatusOptions
                  .filter((s) => s.value !== "IN_TRANSFER")
                  .map((s) => s.value)
                  .join(", ")}
                . Kondisi {assetConditionOptions.map((c) => c.value).join(", ")}
                . Nilai awal aset baru adalah AVAILABLE, GOOD dan IDR.
              </p>
            </details>
            <div className="row">
              <Button
                icon={<DownloadSimpleIcon size={18} />}
                disabled={busy}
                onClick={() => download(template)}
              >
                Unduh templat
              </Button>
              <Upload
                disabled={busy}
                accept=".xlsx"
                showUploadList={false}
                beforeUpload={(file) => {
                  void load(file);
                  return Upload.LIST_IGNORE;
                }}
              >
                <Button
                  type="primary"
                  disabled={busy}
                  icon={<UploadSimpleIcon size={18} />}
                >
                  Pilih Excel
                </Button>
              </Upload>
              <p>.xlsx · Maks. {limit} baris, 5 MB</p>
            </div>
            <Alert
              type="info"
              title={
                <>
                  Tanpa nomor seri, aset selalu dibuat baru. Pilih satu baris
                  per nomor seri. Centang duplikat untuk memperbarui aset yang
                  ada. Kolom opsional kosong mempertahankan data lama, kecuali
                  penempatan saat pindah cabang.
                </>
              }
            />
          </>
        )}
        {busy && <Spin />}
        {error && <Alert type="error" title={error} />}
        {rows.length > 0 && (
          <>
            <div className="row">
              {done ? (
                <>
                  <Tag color="success">
                    Berhasil {rows.filter((r) => r.state === "Berhasil").length}
                  </Tag>
                  <Tag>
                    Dilewati{" "}
                    {
                      rows.filter((r) => !r.selected && r.state !== "Gagal")
                        .length
                    }
                  </Tag>
                </>
              ) : (
                <>
                  <Tag color="success">
                    Valid {rows.filter((r) => r.state === "Valid").length}
                  </Tag>
                  <Tag color="warning">
                    Duplikat {rows.filter((r) => r.state === "Duplikat").length}
                  </Tag>
                </>
              )}
              <Tag color="error">Gagal {failed.length}</Tag>
              {!!failed.length && (
                <Button
                  onClick={() =>
                    download(() =>
                      downloadExcel(
                        "Kesalahan-impor",
                        ["Baris", "Kesalahan", ...headers],
                        failed.map((r) => [
                          r.line,
                          r.message,
                          ...keys.map((k) => r.values[k] ?? ""),
                        ]),
                      ),
                    )
                  }
                >
                  Unduh laporan kesalahan
                </Button>
              )}
            </div>
            <Table<Preview>
              aria-label="Pratinjau impor"
              rowKey="line"
              size="small"
              scroll={{ x: 920, y: 420 }}
              pagination={false}
              dataSource={rows}
              columns={[
                {
                  title: "Baris",
                  width: 88,
                  render: (_, r) =>
                    done ? (
                      r.line
                    ) : (
                      <Checkbox
                        checked={r.selected}
                        disabled={busy || r.state === "Gagal"}
                        onChange={() => toggle(r)}
                        aria-label={"Pilih baris " + r.line}
                      >
                        {r.line}
                      </Checkbox>
                    ),
                },
                {
                  title: "Hasil",
                  width: 112,
                  render: (_, r) =>
                    r.state === "Gagal" ? (
                      <Tag color="error">Gagal</Tag>
                    ) : done && !r.selected ? (
                      <Tag>Dilewati</Tag>
                    ) : (
                      <Tag
                        color={r.state === "Duplikat" ? "warning" : "success"}
                      >
                        {r.state}
                      </Tag>
                    ),
                },
                { title: "Nama aset", dataIndex: ["values", "name"] },
                {
                  title: "Nomor seri",
                  render: (_, r) => r.values.serialNumber || "—",
                },
                { title: "Keterangan", dataIndex: "message" },
                {
                  title: "Data lainnya",
                  render: (_, r) => (
                    <details>
                      <summary>Detail</summary>
                      {keys
                        .filter((k) => r.values[k])
                        .map((k) => (
                          <div key={k}>
                            {columns[k]} · {r.values[k]}
                          </div>
                        ))}
                    </details>
                  ),
                },
              ]}
            />
          </>
        )}
        <div className="actions">
          <Button disabled={busy} onClick={close}>
            Tutup
          </Button>
          {!done && (
            <Button
              type="primary"
              disabled={busy || !chosen.length}
              onClick={() => setConfirm(true)}
            >
              Impor {chosen.length} baris
            </Button>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={confirm}
        loading={busy}
        title="Konfirmasi impor"
        description={
          "Buat " +
          (chosen.length - updates) +
          " aset baru dan perbarui " +
          updates +
          " aset beserta Master Data baru yang diperlukan?"
        }
        confirmText="Simpan"
        onClose={() => setConfirm(false)}
        onConfirm={commit}
      />
    </Modal>
  );
}
