"use client";
import { Alert, Button, Card, DatePicker, Select, Statistic, Tag } from "antd";
import { FileXlsIcon } from "@phosphor-icons/react/dist/csr/FileXls";
import { FilePdfIcon } from "@phosphor-icons/react/dist/csr/FilePdf";
import { PrinterIcon } from "@phosphor-icons/react/dist/csr/Printer";
import { UploadSimpleIcon } from "@phosphor-icons/react/dist/csr/UploadSimple";
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/csr/CalendarBlank";
import dayjs from "dayjs";

import { useMemo, useState } from "react";
import { BaseDataGrid } from "@/components/datagrid/BaseDataGrid";
import {
  fields,
  numericFields,
  displayCell,
  filterFields,
  labels,
  reportData,
  totalLabel,
  type ReportRow,
  type Filters,
} from "./report";
import { exportReport } from "./export";
import type { UserRole } from "@/generated/prisma/client";
import { hasPermission } from "@/features/auth/permissions";
import { ImportDialog } from "./ImportDialog";

const columns = fields.map((field) => ({
  field,
  headerName: labels[field],
  align: numericFields.includes(field) ? ("right" as const) : undefined,
  minWidth: field === "assetCode" ? 244 : 145,
  renderCell: (row: ReportRow) => displayCell(row, field),
}));

export function AssetReports({
  assets,
  role,
}: {
  assets: ReportRow[];
  role: UserRole;
}) {
  const canImport =
    hasPermission(role, "assets_import") ||
    hasPermission(role, "assets_update_excel");
  const [filters, setFilters] = useState<Filters>({});
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [importing, setImporting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const options = useMemo(
    () =>
      filterFields.map((key) => ({
        key,
        values: [
          ...new Set(assets.map((row) => row[key]).filter(Boolean)),
        ].sort(),
      })),
    [assets],
  );
  const data = useMemo(() => reportData(assets, filters), [assets, filters]);
  const invalid = !!(filters.from && filters.to && filters.from > filters.to);
  function apply(next: Filters) {
    setFilters(next);
    setPage(0);
  }
  async function download(format: "Excel" | "PDF" | "Print") {
    setBusy(true);
    setError("");
    try {
      await exportReport(data, format);
    } catch {
      setError(
        "Laporan gagal dibuat. Periksa izin jendela pop-up dan coba lagi.",
      );
    } finally {
      setBusy(false);
    }
  }
  const current = Math.min(
    page,
    Math.max(0, Math.ceil(data.rows.length / size) - 1),
  );
  return (
    <div className="stack">
      <Card
        title="Filter laporan"
        extra={
          <Button type="link" onClick={() => apply({})}>
            Reset filter
          </Button>
        }
      >
        <div className="filters">
          {options.map(({ key, values }) => (
            <div className="field" key={key}>
              <label htmlFor={key}>{labels[key]}</label>
              <Select
                id={key}
                allowClear
                showSearch
                placeholder="Semua"
                value={filters[key] || undefined}
                options={values.map((value) => ({ value, label: value }))}
                onChange={(v) => apply({ ...filters, [key]: v })}
              />
            </div>
          ))}
          <div className="field" style={{ gridColumn: "1/-1", maxWidth: 420 }}>
            <label htmlFor="from">Tanggal perolehan</label>
            <DatePicker.RangePicker
              id={{ start: "from", end: "to" }}
              classNames={{ popup: { root: "report-calendar" } }}
              format="DD/MM/YYYY"
              placeholder={["Mulai", "Sampai"]}
              allowEmpty={[true, true]}
              suffix={<CalendarBlankIcon size={18} />}
              value={[
                filters.from ? dayjs(filters.from) : null,
                filters.to ? dayjs(filters.to) : null,
              ]}
              onChange={(dates) =>
                apply({
                  ...filters,
                  from: dates?.[0]?.format("YYYY-MM-DD"),
                  to: dates?.[1]?.format("YYYY-MM-DD"),
                })
              }
            />
          </div>
        </div>
        {invalid && (
          <Alert
            type="error"
            title="Tanggal akhir harus sama atau setelah tanggal awal."
          />
        )}
      </Card>
      <Card>
        <div className="fields">
          <Statistic
            title="Jumlah kode aset"
            value={data.rows.length}
            groupSeparator="."
          />
          <Statistic
            title="Total unit"
            value={data.rows.reduce(
              (sum, row) => sum + Number(row.quantity),
              0,
            )}
            groupSeparator="."
          />
          <Statistic title="Nilai perolehan" value={totalLabel(data.totals)} />
          {Object.entries({ Status: data.status, Kondisi: data.condition }).map(
            ([title, counts]) => (
              <div className="stack" key={title}>
                <h3>{title}</h3>
                <div className="row">
                  {Object.entries(counts).map(([name, value]) => (
                    <Tag key={name}>
                      {name} · {value}
                    </Tag>
                  ))}
                </div>
              </div>
            ),
          )}
        </div>
      </Card>
      <div className="panel">
        <div className="toolbar">
          <h2>Daftar aset</h2>
          <div className="row">
            {(["Excel", "PDF", "Print"] as const).map((format) => (
              <Button
                key={format}
                icon={
                  format === "Excel" ? (
                    <FileXlsIcon size={18} />
                  ) : format === "PDF" ? (
                    <FilePdfIcon size={18} />
                  ) : (
                    <PrinterIcon size={18} />
                  )
                }
                disabled={busy || !data.rows.length}
                onClick={() => download(format)}
              >
                {format === "Print" ? "Cetak" : format}
              </Button>
            ))}
            {canImport && (
              <Button
                type="primary"
                icon={<UploadSimpleIcon size={18} />}
                onClick={() => setImporting(true)}
              >
                Impor aset
              </Button>
            )}
            {canImport && importing && (
              <ImportDialog
                role={role}
                filtered={{ ids: data.rows.map((r) => r.id) }}
                close={() => setImporting(false)}
              />
            )}
          </div>
        </div>
        {error && <Alert type="error" title={error} />}
        <BaseDataGrid
          columns={columns}
          rows={data.rows.slice(current * size, (current + 1) * size)}
          page={current}
          pageSize={size}
          rowCount={data.rows.length}
          onPageChange={setPage}
          onPageSizeChange={(n) => {
            setSize(n);
            setPage(0);
          }}
          emptyMessage="Tidak ada aset yang sesuai dengan filter."
        />
      </div>
    </div>
  );
}
