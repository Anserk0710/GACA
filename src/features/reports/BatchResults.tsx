"use client";
import { App, Button, Table, Tag } from "antd";
import type { ReactNode } from "react";
import type { RecordData, Result } from "./batch-store";
import { columns, differences, downloadExcel, keys } from "./excel";

export function BatchResults({
  records,
  selection,
  edit,
}: {
  records: RecordData[];
  selection?: { lines: number[]; set: (keys: number[]) => void };
  edit?: (r: Result) => ReactNode;
}) {
  const { message } = App.useApp();
  const errors = records.filter((r) => r.result.state === "Gagal");
  const rows = records.map((r) => r.result);
  const raw = new Map(records.map((r) => [r.result.line, r.values]));
  async function report() {
    try {
      await downloadExcel(
        "Kesalahan-impor",
        ["Baris", "Kesalahan", ...keys.map((k) => columns[k])],
        errors.map(({ result: r, values }) => [
          r.line,
          r.message,
          ...keys.map((k) => values?.[k] ?? ""),
        ]),
      );
    } catch {
      message.error("Gagal mengunduh laporan.");
    }
  }
  return (
    <>
      {selection && (
        <div className="row">
          <Button
            size="small"
            onClick={() =>
              selection.set(
                rows.filter((r) => r.state === "Valid").map((r) => r.line),
              )
            }
          >
            Pilih semua yang valid
          </Button>
          <Button size="small" onClick={() => selection.set([])}>
            Batalkan pilihan
          </Button>
        </div>
      )}
      <div className="row">
        {(["Valid", "Berhasil", "Gagal", "Dilewati"] as const).map((s) => {
          const n = rows.filter((r) => r.state === s).length;
          return n ? (
            <Tag
              key={s}
              color={
                s === "Gagal"
                  ? "error"
                  : s === "Dilewati"
                    ? "default"
                    : "success"
              }
            >
              {s} {n}
            </Tag>
          ) : null;
        })}
        {!!errors.length && (
          <Button onClick={report}>Unduh laporan kesalahan</Button>
        )}
      </div>
      <Table<Result>
        aria-label="Perbandingan aset"
        rowKey="line"
        size="small"
        scroll={{ x: 820, y: 380 }}
        pagination={{
          defaultPageSize: 20,
          showSizeChanger: true,
          hideOnSinglePage: true,
        }}
        rowSelection={
          selection
            ? {
                selectedRowKeys: selection.lines,
                onChange: (ks) => selection.set(ks.map(Number)),
                getCheckboxProps: (r) => ({
                  disabled: r.state !== "Valid",
                  "aria-label": "Pilih baris " + r.line,
                }),
              }
            : undefined
        }
        dataSource={rows}
        columns={[
          { title: "Baris", dataIndex: "line", width: 62 },
          {
            title: "Aset",
            width: 196,
            render: (_, r) => (
              <>
                {r.assetCode || "Kode otomatis"}
                <br />
                {r.after?.name || r.before?.name || raw.get(r.line)?.name}
              </>
            ),
          },
          {
            title: "Hasil",
            width: 220,
            render: (_, r) => (
              <>
                <Tag
                  color={
                    r.state === "Gagal"
                      ? "error"
                      : r.state === "Dilewati"
                        ? "default"
                        : "success"
                  }
                >
                  {r.state}
                </Tag>{" "}
                {r.message}
                {r.move && (
                  <div>
                    <Tag color="warning">Pindah cabang</Tag>
                  </div>
                )}
                {r.masters && <div>Master baru · {r.masters}</div>}
                {edit?.(r)}
              </>
            ),
          },
          {
            title: "Kolom · Sebelum → Sesudah",
            render: (_, r) => {
              if (!r.after) return "—";
              const diff = differences(r.before, r.after);
              const details = diff.map((k) => (
                <div key={k} style={{ overflowWrap: "anywhere" }}>
                  {columns[k]} · {r.before?.[k] || "—"} →{" "}
                  <strong>{r.after?.[k] || "—"}</strong>
                </div>
              ));
              return diff.length > 4 ? (
                <details>
                  <summary>{diff.length} kolom</summary>
                  {details}
                </details>
              ) : (
                details
              );
            },
          },
        ]}
      />
    </>
  );
}
