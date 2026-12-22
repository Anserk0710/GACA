"use client";
import { useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  Input,
  Modal,
  Select,
  Spin,
  Upload,
} from "antd";
import { UploadSimpleIcon } from "@phosphor-icons/react/dist/csr/UploadSimple";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  assetStatusOptions,
  assetConditionOptions,
} from "@/features/assets/schemas";
import { hasPermission } from "@/features/auth/permissions";
import type { UserRole } from "@/generated/prisma/client";
import { importAssets, matchOptions, templateRows } from "./actions";
import { BatchEditor, MatchMaster } from "./BatchEditor";
import { BatchResults } from "./BatchResults";
import type { Result } from "./batch-store";
import type { Catalog } from "./masters";
import {
  templateKeys,
  headers,
  modes,
  limit,
  readExcel,
  template,
  downloadExcel,
  type ImportRow,
  type Mode,
} from "./excel";

export async function exportTemplate(
  source: Parameters<typeof templateRows>[0],
) {
  if ("ids" in source && !source.ids.length)
    throw new Error("Tidak ada aset yang sesuai filter.");
  if ("ids" in source && source.ids.length > limit)
    throw new Error("Pilih maksimal 1.000 aset.");
  const data = await templateRows(source);
  if (!data.rows) throw new Error(data.error);
  await downloadExcel(
    "Update-aset",
    headers,
    data.rows.map((r) => templateKeys.map((k) => r.values[k] ?? "")),
  );
}

export function ImportDialog({
  close,
  role,
  initial,
  filtered,
}: {
  close: (saved: boolean) => void;
  role: UserRole;
  initial?: ImportRow[];
  filtered?: Parameters<typeof templateRows>[0];
}) {
  const create = hasPermission(role, "assets_import");
  const update = hasPermission(role, "assets_update_excel");
  const canExport = hasPermission(role, "assets_export_template");
  const [mode, setMode] = useState<Mode>(
    initial ? "table" : create ? "create" : "update",
  );
  const [rows, setRows] = useState<ImportRow[]>(initial ?? []);
  const [results, setResults] = useState<Result[]>([]);
  const [lines, setLines] = useState<number[]>([]);
  const [fileName, setFileName] = useState("Daftar aset");
  const [reason, setReason] = useState("");
  const [allowMove, setAllowMove] = useState(false);
  const [allowMasters, setAllowMasters] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [catalog, setCatalog] = useState<Catalog>();
  const [match, setMatch] = useState<ImportRow>();
  const selected = new Set(lines);
  const chosen = results.filter((r) => selected.has(r.line));
  const moves = chosen.some((r) => r.move);
  const financial = chosen.some((r) => r.financial);
  const masters = chosen.some((r) => r.masters);
  const updates = chosen.filter((r) => r.target).length;
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Proses gagal. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }
  async function preview(data: ImportRow[], name?: string) {
    const response = await importAssets(data, {
      mode,
      fileName: name ?? fileName,
    });
    setRows(data);
    setResults(response.results);
    if (name) {
      setFileName(name);
      setReason("");
    }
    // Keep deliberate exclusions when the user rematches master data.
    const excluded = new Set(
      name
        ? []
        : results
            .filter((r) => r.state === "Valid" && !selected.has(r.line))
            .map((r) => r.line),
    );
    setLines(
      response.results
        .filter((r) => r.state === "Valid" && !excluded.has(r.line))
        .map((r) => r.line),
    );
    setAllowMove(false);
    setAllowMasters(false);
  }
  async function commit() {
    setConfirm(false);
    await run(async () => {
      try {
        const data = rows.map((r, i) => {
          const item = results[i];
          return {
            ...r,
            target: item.target,
            skip: item.state !== "Gagal" && !selected.has(r.line),
            problem:
              item.state === "Gagal" ? item.message.slice(0, 191) : undefined,
          };
        });
        const response = await importAssets(data, {
          mode,
          fileName,
          reason,
          allowMove,
          allowMasters,
          confirm: true,
        });
        setResults(response.results);
      } catch {
        setError(
          "Hasil belum dapat dipastikan. Periksa riwayat batch sebelum mencoba lagi.",
        );
        setResults([]);
      } finally {
        setDone(true);
      }
    });
  }
  return (
    <Modal
      open
      title={done ? "Hasil batch" : initial ? "Update massal" : "Impor aset"}
      width={1100}
      footer={null}
      closable={!busy}
      onCancel={() => !busy && close(done)}
    >
      <div className="stack">
        {!done && !initial && (
          <>
            <div className="row">
              <Select
                aria-label="Mode impor"
                style={{ width: 250 }}
                value={mode}
                disabled={busy}
                onChange={(value) => {
                  setMode(value);
                  setRows([]);
                  setResults([]);
                  setError("");
                }}
                options={Object.entries(modes)
                  .filter(([k]) =>
                    k === "create"
                      ? create
                      : k === "update"
                        ? update
                        : k === "auto" && create && update,
                  )
                  .map(([value, label]) => ({ value, label }))}
              />
              {canExport && (
                <>
                  <Button disabled={busy} onClick={() => run(template)}>
                    Templat kosong
                  </Button>
                  {filtered && (
                    <Button
                      disabled={busy}
                      onClick={() => run(() => exportTemplate(filtered))}
                    >
                      Templat sesuai filter
                    </Button>
                  )}
                </>
              )}
              <Upload
                accept=".xlsx"
                showUploadList={false}
                disabled={busy}
                beforeUpload={(file) => {
                  void run(async () => {
                    setResults([]);
                    setRows([]);
                    if (
                      !/\.xlsx$/i.test(file.name) ||
                      file.size > 5 * 1024 * 1024
                    )
                      throw new Error("Pilih file .xlsx hingga 5 MB.");
                    await preview(
                      await readExcel(await file.arrayBuffer()),
                      file.name.slice(-191),
                    );
                  });
                  return Upload.LIST_IGNORE;
                }}
              >
                <Button
                  icon={<UploadSimpleIcon size={16} />}
                  type="primary"
                  disabled={busy}
                >
                  Pilih Excel
                </Button>
              </Upload>
            </div>
            <Alert
              type="info"
              title={
                mode === "create"
                  ? "Kosongkan kode aset. Isi nama aset, kode cabang, kode kategori, dan kode tipe."
                  : mode === "update"
                    ? "Kode aset wajib terdaftar. Sel kosong mempertahankan data lama."
                    : "Kode kosong membuat aset baru. Kode terdaftar memperbarui aset. Kode lain ditolak."
              }
            />
            <details>
              <summary>Petunjuk Excel · 1.000 baris, maks. 5 MB</summary>
              Isi lembar Aset tanpa rumus. Untuk aset baru, isi nama aset, kode
              cabang, kode kategori, dan kode tipe. Pilih kode tipe yang
              terdaftar dalam kategori tersebut. Jika mengisi kode departemen,
              gunakan kode yang sesuai dengan cabang. Nama akan muncul di
              pratinjau. Gunakan YYYY-MM-DD dan harga per unit tanpa pemisah
              ribuan. Gunakan titik desimal. Untuk penyusutan 20% isi 20 beserta
              harga dan tanggal pembelian. Status{" "}
              {assetStatusOptions
                .filter((s) => s.value !== "IN_TRANSFER")
                .map((s) => s.value)
                .join(", ")}
              . Kondisi {assetConditionOptions.map((s) => s.value).join(", ")}.
              Nilai awal AVAILABLE, GOOD, IDR dan 1 unit. Sel kosong tidak
              menghapus data saat update.
            </details>
          </>
        )}
        {busy && <Spin />}
        {error && <Alert type="error" title={error} />}
        {initial && !results.length && !done && (
          <BatchEditor rows={rows} set={setRows} />
        )}
        {!!results.length && (
          <>
            <BatchResults
              records={results.map((result, i) => ({
                result,
                values: rows[i].values,
              }))}
              selection={done || busy ? undefined : { lines, set: setLines }}
              edit={
                !done && hasPermission(role, "master_data_view")
                  ? (r) => (
                      <Button
                        type="link"
                        size="small"
                        disabled={busy}
                        onClick={() =>
                          run(async () => {
                            if (!catalog) setCatalog(await matchOptions());
                            setMatch(rows.find((item) => item.line === r.line));
                          })
                        }
                      >
                        Cocokkan master
                      </Button>
                    )
                  : undefined
              }
            />
            {!done && (
              <>
                {masters && (
                  <Checkbox
                    checked={allowMasters}
                    onChange={(e) => setAllowMasters(e.target.checked)}
                  >
                    Buat master baru yang ditampilkan pada pratinjau
                  </Checkbox>
                )}
                {moves && (
                  <Alert
                    type="warning"
                    title={
                      <Checkbox
                        checked={allowMove}
                        onChange={(e) => setAllowMove(e.target.checked)}
                      >
                        Saya menyetujui perpindahan cabang dan pelepasan
                        penempatan lama yang tidak sesuai.
                      </Checkbox>
                    }
                  />
                )}
                <Input
                  aria-label="Alasan perubahan"
                  value={reason}
                  maxLength={191}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={
                    moves || financial
                      ? "Alasan wajib untuk perubahan finansial atau cabang"
                      : "Alasan perubahan (opsional)"
                  }
                />
              </>
            )}
          </>
        )}
        <div className="actions">
          <Button disabled={busy} onClick={() => close(done)}>
            Tutup
          </Button>
          {!done && initial && (
            <Button
              disabled={busy}
              onClick={() =>
                results.length ? setResults([]) : run(() => preview(rows))
              }
            >
              {results.length ? "Kembali ke tabel" : "Pratinjau"}
            </Button>
          )}
          {!done && !!results.length && (
            <Button
              type="primary"
              disabled={
                busy ||
                !chosen.length ||
                (moves && !allowMove) ||
                (masters && !allowMasters) ||
                ((moves || financial) && !reason.trim())
              }
              onClick={() => setConfirm(true)}
            >
              Simpan {chosen.length} baris
            </Button>
          )}
        </div>
      </div>
      {match && catalog && (
        <MatchMaster
          row={match}
          catalog={catalog}
          close={() => setMatch(undefined)}
          apply={(r) => {
            setMatch(undefined);
            void run(() =>
              preview(rows.map((item) => (item.line === r.line ? r : item))),
            );
          }}
        />
      )}
      <ConfirmDialog
        open={confirm}
        loading={busy}
        title="Konfirmasi batch"
        description={
          "Buat " +
          (chosen.length - updates) +
          " aset dan perbarui " +
          updates +
          " aset?"
        }
        confirmText="Simpan"
        onConfirm={commit}
        onClose={() => setConfirm(false)}
      />
    </Modal>
  );
}
