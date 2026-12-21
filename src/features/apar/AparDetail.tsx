"use client";
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Empty,
  Input,
  Modal,
  Tabs,
  Tag,
} from "antd";
import { useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/layout/PageHeader";
import { AssetQrPanel } from "@/features/qr/components/AssetQrPanel";
import { annualCard, displayDate, keys, parts } from "./model";
import { resolveFinding } from "./actions";
import { AparForm, useSave } from "./AparForm";
import { InspectionForm } from "./InspectionForm";
import type { UnitDetail } from "./data";
import css from "./apar.module.css";

function AnnualHistory({
  detail,
  year,
  setYear,
  currentYear,
}: {
  detail: UnitDetail;
  year: string;
  currentYear: string;
  setYear: (year: string) => void;
}) {
  const { unit, history } = detail;
  const years = [
    ...new Set([
      year,
      currentYear,
      ...history.map((row) => row.date.slice(0, 4)),
    ]),
  ]
    .sort()
    .reverse();
  return (
    <div className="stack">
      <div className="row">
        <h2>Kartu pemeriksaan APAR</h2>
        <select
          className={css.year}
          aria-label="Tahun pemeriksaan"
          value={year}
          onChange={(e) => setYear(e.target.value)}
        >
          {years.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
        <Button className={css.noPrint} onClick={() => window.print()}>
          Cetak kartu
        </Button>
      </div>
      <div>
        {unit.code} · {unit.name} · {unit.branch} · {unit.location} ·{" "}
        {unit.placement}
      </div>
      <div
        className={"apar-card " + css.history}
        tabIndex={0}
        aria-label="Riwayat pemeriksaan per bulan"
      >
        <table>
          <thead>
            <tr>
              {[
                "Tanggal",
                "Bulan",
                ...Object.values(parts),
                "Paraf",
                "Keterangan",
              ].map((label) => (
                <th scope="col" key={label}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          {annualCard(history, year).map(({ month, records }) => (
            <tbody key={month}>
              {records.length ? (
                records.map((row, index) => (
                  <tr key={row.id}>
                    <td>{row.date.slice(8)}</td>
                    {index === 0 && <td rowSpan={records.length}>{month}</td>}
                    {keys.map((key) => (
                      <td
                        key={key}
                        style={{
                          color:
                            row[key] === "Tidak Baik" ? "#b52f36" : undefined,
                        }}
                      >
                        {row[key] || "—"}
                      </td>
                    ))}
                    <td>
                      {row.signature && (
                        <svg
                          viewBox="0 0 1000 500"
                          role="img"
                          aria-label={"Paraf " + row.inspector}
                        >
                          {row.signature.map((stroke, i) => (
                            <polyline
                              key={i}
                              points={stroke
                                .map(([x, y]) => x + "," + y / 2)
                                .join(" ")}
                              fill="none"
                              stroke="#192945"
                              strokeWidth={7}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          ))}
                        </svg>
                      )}
                      {row.inspector}
                    </td>
                    <td>
                      {row.notes || "—"}
                      {row.resolution && (
                        <p className="muted">
                          Tindak lanjut · {row.resolution}
                        </p>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td>—</td>
                  <td>{month}</td>
                  <td colSpan={6}>—</td>
                </tr>
              )}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}
function Findings({
  detail,
  canManage,
}: {
  detail: UnitDetail;
  canManage: boolean;
}) {
  const { submit, error, busy, setError } = useSave();
  const [id, setId] = useState(""),
    [resolution, setResolution] = useState("");
  const records = detail.history.filter((r) => r.result === "Tidak Baik");
  return (
    <div className="stack">
      {!records.length && <Empty description="Belum ada temuan." />}
      {records.map((r) => (
        <Card size="small" key={r.id}>
          <div className="stack">
            <div className="row">
              <Tag color={r.resolved ? "success" : "warning"}>
                {r.resolved ? "Selesai" : "Terbuka"}
              </Tag>
              <strong>
                {displayDate(r.date)} · {r.inspector}
              </strong>
            </div>
            <p>
              {keys
                .filter((k) => r[k] === "Tidak Baik")
                .map((k) => parts[k])
                .join(", ")}{" "}
              · {r.notes}
            </p>
            {r.resolved ? (
              <p>
                Tindak lanjut {displayDate(r.resolved)} · {r.resolution}
              </p>
            ) : (
              canManage && (
                <Button
                  onClick={() => {
                    setId(r.id);
                    setResolution("");
                    setError("");
                  }}
                >
                  Catat tindak lanjut
                </Button>
              )
            )}
          </div>
        </Card>
      ))}
      <Modal
        open={!!id}
        title="Selesaikan temuan"
        onCancel={() => setId("")}
        confirmLoading={busy}
        okText="Simpan tindakan"
        cancelText="Batal"
        onOk={() =>
          submit(
            () => resolveFinding({ id, assetId: detail.unit.id, resolution }),
            () => setId(""),
          )
        }
      >
        <label htmlFor="resolution">Tindakan yang sudah dilakukan</label>
        <Input.TextArea
          id="resolution"
          maxLength={191}
          value={resolution}
          onChange={(e) => setResolution(e.target.value)}
        />
        {error && <Alert type="error" title={error} />}
      </Modal>
    </div>
  );
}
export function AparDetail({
  detail,
  day,
  name,
  canManage,
  canInspect,
  internal,
  inspect,
  edit,
  tab,
}: {
  detail: UnitDetail;
  day: string;
  name: string;
  canManage: boolean;
  canInspect: boolean;
  internal: boolean;
  inspect: boolean;
  edit: boolean;
  tab?: string;
}) {
  const { unit: u } = detail;
  const [editing, setEditing] = useState(edit && canManage);
  const [checking, setChecking] = useState(
    inspect && canInspect && u.registered,
  );
  const [active, setActive] = useState(tab === "issues" ? "issues" : "history");
  const [year, setYear] = useState(day.slice(0, 4));
  function close() {
    setChecking(false);
    setEditing(false);
    window.history.replaceState(null, "", "/apar/" + u.id);
  }
  return (
    <div className="stack">
      <div className={css.noPrint}>
        <Link href="/apar">← Monitoring APAR</Link>
        <div className={css.heading} style={{ marginTop: 16 }}>
          <PageHeader
            title={u.name}
            description={
              u.code + " · " + u.branch + " · " + (u.location || "Tanpa lokasi")
            }
          />
          <div className="actions">
            {internal && <Button href={"/assets/" + u.id}>Detail aset</Button>}
            {canManage && (
              <Button onClick={() => setEditing(true)}>
                {u.registered ? "Edit APAR" : "Lengkapi APAR"}
              </Button>
            )}
            {canInspect && u.registered && (
              <Button type="primary" onClick={() => setChecking(true)}>
                Catat inspeksi
              </Button>
            )}
          </div>
        </div>
      </div>
      {!u.complete && (
        <Alert
          type="warning"
          title="Data APAR belum lengkap"
          description="Admin GA dapat melengkapi spesifikasi dan jadwal tabung."
        />
      )}
      <Card className={css.noPrint}>
        <div className="stack">
          <Descriptions
            items={Object.entries({
              Media: u.mediaType,
              Kapasitas: u.capacity,
              "Nomor seri": u.serialNumber,
              Penempatan: u.placement,
              PIC: u.pic,
              "Terakhir diperiksa": u.last
                ? displayDate(u.last)
                : "Belum diperiksa",
              "Inspeksi berikut": displayDate(u.next),
              "Masa berlaku": displayDate(u.expiry),
            }).map(([label, value]) => ({
              key: label,
              label,
              children: value || "—",
            }))}
          />
          <div className="row">
            {u.flags.expired && <Tag color="error">Kedaluwarsa</Tag>}
            {u.flags.late && <Tag color="error">Inspeksi terlambat</Tag>}
            {u.open > 0 && (
              <Button onClick={() => setActive("issues")}>
                {u.open} temuan terbuka
              </Button>
            )}
          </div>
        </div>
      </Card>
      <Card>
        <Tabs
          activeKey={active}
          onChange={setActive}
          items={[
            {
              key: "history",
              label: "Riwayat inspeksi",
              children: (
                <AnnualHistory
                  currentYear={day.slice(0, 4)}
                  detail={detail}
                  year={year}
                  setYear={setYear}
                />
              ),
            },
            {
              key: "issues",
              label: "Temuan",
              children: <Findings detail={detail} canManage={canManage} />,
            },
            ...(internal
              ? [
                  {
                    key: "qr",
                    label: "Kode QR",
                    children: (
                      <AssetQrPanel
                        assetId={u.id}
                        assetCode={u.code}
                        assetName={u.name}
                        canManage={canManage}
                      />
                    ),
                  },
                ]
              : []),
          ]}
        />
      </Card>
      {editing && <AparForm unit={u} day={day} onClose={close} />}
      {checking && (
        <InspectionForm
          unit={u}
          name={name}
          day={day}
          onClose={close}
          onSaved={(y) => {
            close();
            setYear(y);
            setActive("history");
          }}
        />
      )}
    </div>
  );
}
