"use client";
import {
  App,
  Button,
  Card,
  Input,
  Modal,
  Progress,
  Select,
  Tabs,
  Tag,
  Pagination,
  Empty,
} from "antd";
import { QrCodeIcon } from "@phosphor-icons/react/dist/csr/QrCode";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";
import { useRouter } from "next/navigation";
import { getPublicAssetByQrToken } from "@/features/qr/actions";
import { useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/layout/PageHeader";
import {
  BaseDataGrid,
  type BaseDataGridColumn,
} from "@/components/datagrid/BaseDataGrid";
import { QrScannerClient } from "@/features/qr/components/QrScannerClient";
import { downloadExcel } from "@/features/reports/excel";
import { logExport } from "@/features/reports/actions";
import { AparForm, type Options } from "./AparForm";
import { displayDate, months, statusNames, type Filter } from "./model";
import type { Unit } from "./data";
import css from "./apar.module.css";

const metrics: Filter[] = ["all", "soon", "late", "expired", "open"];
const tags: Filter[] = ["open", "expired", "late", "soon", "incomplete"];
const labels = {
  ...statusNames,
  open: "Ada temuan",
  late: "Terlambat",
  soon: "Dalam 7 hari",
};
function choices(values: string[]) {
  return [...new Set(values.filter(Boolean))]
    .sort()
    .map((value) => ({ value, label: value }));
}
function badges(u: Unit) {
  const active = tags.filter((key) => u.flags[key]);
  return (
    <div className={css.chips}>
      {active.length ? (
        active.map((key) => (
          <Tag
            key={key}
            color={
              key === "late" || key === "expired"
                ? "error"
                : key === "open"
                  ? "warning"
                  : key === "soon"
                    ? "processing"
                    : "default"
            }
          >
            {labels[key]}
          </Tag>
        ))
      ) : (
        <Tag color="success">Terjadwal</Tag>
      )}
    </div>
  );
}
export function AparDashboard({
  units,
  day,
  options,
  canInspect,
  canExport,
}: {
  units: Unit[];
  day: string;
  options: Options | null;
  canInspect: boolean;
  canExport: boolean;
}) {
  const [branch, setBranch] = useState<string>(),
    [location, setLocation] = useState<string>(),
    [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all"),
    [tab, setTab] = useState("all");
  const [page, setPage] = useState(0),
    [size, setSize] = useState(10);
  const [adding, setAdding] = useState(false),
    [scan, setScan] = useState(false);
  const { message } = App.useApp();
  const router = useRouter();
  async function openQr(token: string) {
    setScan(false);
    try {
      const result = await getPublicAssetByQrToken(token);
      const unit =
        result.success && units.find((u) => u.id === result.data.assetId);
      if (!unit)
        return message.warning(
          "QR tidak cocok dengan APAR yang dapat Anda akses.",
        );
      router.push(
        "/apar/" +
          unit.id +
          (canInspect && unit.registered ? "?inspect=1" : ""),
      );
    } catch {
      message.error("Verifikasi QR gagal. Coba lagi.");
    }
  }
  const scope = units.filter(
    (u) =>
      (!branch || u.branch === branch) &&
      (!location || u.location === location),
  );
  const inspected = scope.filter((u) =>
    u.last.startsWith(day.slice(0, 7)),
  ).length;
  const urgent = scope.filter(
    (u) => u.flags.open || u.flags.expired || u.flags.late,
  );
  const rows = scope.filter(
    (u) =>
      u.flags[filter] &&
      [u.name, u.code, u.serialNumber, u.placement, u.location, u.mediaType]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  if (tab === "schedule") rows.sort((a, b) => a.next.localeCompare(b.next));
  if (tab === "history") rows.sort((a, b) => b.last.localeCompare(a.last));
  const current = Math.min(
    page,
    Math.max(0, Math.ceil(rows.length / size) - 1),
  );
  const slice = rows.slice(current * size, current * size + size);
  function select(key: Filter, nextTab = "all") {
    setTab(nextTab);
    setFilter(key);
    setPage(0);
  }
  function action(u: Unit) {
    const base = "/apar/" + u.id;
    if (tab === "history") return <Button href={base}>Riwayat</Button>;
    if (options && !u.registered)
      return <Button href={base + "?edit=1"}>Lengkapi</Button>;
    if (u.open && options)
      return <Button href={base + "?tab=issues"}>Tindak lanjuti</Button>;
    if (canInspect && u.registered)
      return <Button href={base + "?inspect=1"}>Periksa</Button>;
    return <Button href={base}>Detail</Button>;
  }
  const columns: BaseDataGridColumn<Unit>[] = [
    {
      field: "code",
      headerName: "Kode aset",
      minWidth: 227,
      renderCell: (u) => (
        <>
          <Link className="asset-code" href={"/apar/" + u.id}>
            {u.code}
          </Link>
          <p>{u.name}</p>
        </>
      ),
    },
    {
      field: "location",
      headerName: "Lokasi",
      renderCell: (u) => (
        <>
          {u.location || "—"}
          <p className="muted">{u.branch}</p>
        </>
      ),
    },
    {
      field: "last",
      headerName: "Terakhir diperiksa",
      renderCell: (u) => (u.last ? displayDate(u.last) : "Belum diperiksa"),
    },
    {
      field: "next",
      headerName: "Inspeksi berikut",
      renderCell: (u) => displayDate(u.next),
    },
    {
      field: "expiry",
      headerName: "Masa berlaku",
      renderCell: (u) => displayDate(u.expiry),
    },
    {
      field: "status",
      headerName: "Status",
      minWidth: 180,
      renderCell: badges,
    },
    {
      field: "actions",
      headerName: "Tindakan",
      minWidth: 158,
      renderCell: action,
    },
  ];
  async function download() {
    try {
      await logExport("Excel", rows.length, "APAR");
      await downloadExcel(
        "APAR-" + day,
        [
          "Kode aset",
          "Nama",
          "Nomor seri",
          "Cabang",
          "Lokasi",
          "Penempatan",
          "Media",
          "Kapasitas",
          "PIC",
          "Inspeksi terakhir",
          "Inspeksi berikut",
          "Masa berlaku",
          "Temuan terbuka",
          "Status",
        ],
        rows.map((u) => [
          u.code,
          u.name,
          u.serialNumber,
          u.branch,
          u.location,
          u.placement,
          u.mediaType,
          u.capacity,
          u.pic,
          u.last,
          u.next,
          u.expiry,
          u.open,
          tags
            .filter((k) => u.flags[k])
            .map((k) => labels[k])
            .join(", ") || "Terjadwal",
        ]),
      );
    } catch {
      message.error("Gagal mengekspor data APAR.");
    }
  }
  return (
    <div className="stack">
      <div className={css.heading}>
        <PageHeader
          title="Monitoring APAR"
          description={
            (branch || "Semua cabang") +
            " · " +
            months[Number(day.slice(5, 7)) - 1] +
            " " +
            day.slice(0, 4)
          }
        />
        <div className="actions">
          <Button icon={<QrCodeIcon size={20} />} onClick={() => setScan(true)}>
            Pindai QR
          </Button>
          {options && (
            <Button
              type="primary"
              icon={<PlusIcon size={18} />}
              onClick={() => setAdding(true)}
            >
              Tambah APAR
            </Button>
          )}
        </div>
      </div>
      <div className={css.metrics}>
        {metrics.map((key) => (
          <button
            key={key}
            aria-pressed={filter === key}
            onClick={() =>
              select(
                key,
                key === "open"
                  ? "open"
                  : key === "late" || key === "soon"
                    ? "schedule"
                    : "all",
              )
            }
          >
            <span>{statusNames[key]}</span>
            <strong>{scope.filter((u) => u.flags[key]).length}</strong>
          </button>
        ))}
      </div>
      <div className={css.summary}>
        <Card title="Progres inspeksi bulan ini">
          <div className="stack">
            <h2>
              {inspected} dari {scope.length} unit diperiksa
            </h2>
            <Progress
              percent={
                scope.length ? Math.round((inspected / scope.length) * 100) : 0
              }
              strokeColor="#304b8e"
            />
            <p className="muted">
              Pemeriksaan ulang dihitung satu kali per unit.
            </p>
          </div>
        </Card>
        <Card title="Perlu ditindaklanjuti">
          {urgent.length ? (
            urgent.slice(0, 3).map((u) => (
              <div className={css.alertRow} key={u.id}>
                <Link
                  className="asset-code"
                  href={"/apar/" + u.id + (u.open ? "?tab=issues" : "")}
                >
                  {u.code}
                </Link>
                {badges(u)}
              </div>
            ))
          ) : (
            <p className="muted">
              Tidak ada temuan, keterlambatan, atau unit kedaluwarsa.
            </p>
          )}
        </Card>
      </div>
      <section className="panel">
        <div style={{ padding: "0 16px" }}>
          <Tabs
            activeKey={tab}
            onChange={(key) => select(key === "open" ? "open" : "all", key)}
            items={[
              { key: "all", label: "Semua APAR" },
              { key: "schedule", label: "Jadwal inspeksi" },
              { key: "open", label: "Temuan" },
              { key: "history", label: "Riwayat" },
            ]}
          />
          <div className="filters">
            <Input
              allowClear
              aria-label="Cari APAR"
              placeholder="Cari APAR"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
            />
            <Select
              allowClear
              aria-label="Cabang"
              placeholder="Semua cabang"
              value={branch}
              options={choices(units.map((u) => u.branch))}
              onChange={(v) => {
                setBranch(v);
                setLocation(undefined);
                setPage(0);
              }}
            />
            <Select
              allowClear
              aria-label="Lokasi"
              placeholder="Semua lokasi"
              value={location}
              options={choices(
                units
                  .filter((u) => !branch || u.branch === branch)
                  .map((u) => u.location),
              )}
              onChange={(v) => {
                setLocation(v);
                setPage(0);
              }}
            />
            <Select
              aria-label="Status APAR"
              value={filter}
              options={Object.entries(statusNames).map(([value, label]) => ({
                value,
                label: value === "all" ? "Semua status" : label,
              }))}
              onChange={(key) =>
                select(
                  key,
                  key === "open" ? "open" : tab === "open" ? "all" : tab,
                )
              }
            />
            {canExport && (
              <Button onClick={download} disabled={!rows.length}>
                Ekspor Excel
              </Button>
            )}
          </div>
          <p className="muted" style={{ marginBlock: 12 }}>
            {tab === "history"
              ? "Pemeriksaan terbaru tiap unit. Buka riwayat untuk melihat kartu tahunan."
              : tab === "schedule"
                ? "Urut berdasarkan jadwal berikut. Jadwal terdekat mencakup 7 hari ke depan."
                : tab === "open"
                  ? "Unit dengan temuan yang belum diselesaikan."
                  : rows.length + " unit ditampilkan"}
          </p>
        </div>
        <div className={css.desktop}>
          <BaseDataGrid
            columns={columns}
            rows={slice}
            rowCount={rows.length}
            page={current}
            pageSize={size}
            onPageChange={setPage}
            onPageSizeChange={(n) => {
              setSize(n);
              setPage(0);
            }}
          />
        </div>
        <div className={css.mobile} style={{ padding: 12 }}>
          {slice.map((u) => (
            <Card key={u.id} size="small">
              <div className="stack">
                <Link className="asset-code" href={"/apar/" + u.id}>
                  {u.code}
                </Link>
                <div>
                  {u.name} · {u.location || u.branch}
                  <p className="muted">{u.placement}</p>
                </div>
                {badges(u)}
                <div>
                  Terakhir diperiksa · {u.last ? displayDate(u.last) : "—"}
                  <p>Jadwal · {displayDate(u.next)}</p>
                  <p>Masa berlaku · {displayDate(u.expiry)}</p>
                </div>
                {action(u)}
              </div>
            </Card>
          ))}
          {!rows.length && <Empty description="Tidak ada APAR yang sesuai." />}
          <Pagination
            simple
            current={current + 1}
            total={rows.length}
            pageSize={size}
            onChange={(n) => setPage(n - 1)}
            hideOnSinglePage
          />
        </div>
      </section>
      {adding && options && (
        <AparForm
          day={day}
          options={options}
          available={units.filter((u) => !u.registered)}
          onClose={() => setAdding(false)}
        />
      )}
      {scan && (
        <Modal
          open
          title="Pindai QR APAR"
          footer={null}
          width={790}
          onCancel={() => setScan(false)}
        >
          <QrScannerClient onScan={openQr} />
        </Modal>
      )}
    </div>
  );
}
