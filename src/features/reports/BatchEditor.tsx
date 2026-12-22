"use client";
import { useState } from "react";
import { Button, Input, Select, Table, Modal } from "antd";
import {
  assetStatusOptions,
  assetConditionOptions,
} from "@/features/assets/schemas";
import { columns, keys, masterCodes, type ImportRow } from "./excel";
import type { Catalog, Kind } from "./masters";
type Field = keyof typeof columns;

function fieldInput(
  k: Field,
  value: string,
  set: (v: string) => void,
  label: string,
) {
  const props = {
    "aria-label": label + " · " + columns[k],
    style: { width: "100%" },
    value,
    onChange: set,
  };
  if (k === "status" || k === "condition")
    return (
      <Select<string, { value: string; label: string }>
        {...props}
        options={
          k === "status"
            ? assetStatusOptions.filter((o) => o.value !== "IN_TRANSFER")
            : assetConditionOptions
        }
      />
    );
  return (
    <Input
      {...props}
      placeholder={k.endsWith("Date") ? "YYYY-MM-DD" : columns[k]}
      maxLength={191}
      onChange={(e) => set(e.target.value)}
    />
  );
}

export function BatchEditor({
  rows,
  set,
}: {
  rows: ImportRow[];
  set: (rows: ImportRow[]) => void;
}) {
  const [fields, setFields] = useState<Field[]>([
    "status",
    "condition",
    "location",
  ]);
  const [uniform, setUniform] = useState<ImportRow["values"]>({});
  function change(k: Field, value: string, line?: number) {
    set(
      rows.map((r) => {
        if (line && r.line !== line) return r;
        const values = { ...r.values, [k]: value };
        if (k in masterCodes) delete values[masterCodes[k as Kind]];
        return { ...r, values };
      }),
    );
  }
  return (
    <>
      <p>
        Pilih kolom, lalu terapkan nilai ke semua aset atau edit tiap sel. Nilai
        kosong mempertahankan data lama.
      </p>
      <Select
        mode="multiple"
        aria-label="Kolom yang ditampilkan"
        value={fields}
        onChange={setFields}
        style={{ width: "100%" }}
        options={keys
          .filter((k) => k !== "assetCode")
          .map((value) => ({ value, label: columns[value] }))}
      />
      <Table<ImportRow>
        rowKey="line"
        size="small"
        scroll={{ x: 240 + fields.length * 225, y: 350 }}
        pagination={{ defaultPageSize: 10 }}
        dataSource={rows}
        columns={[
          {
            title: "Aset",
            width: 190,
            fixed:
              typeof window !== "undefined" && window.innerWidth > 600
                ? "left"
                : undefined,
            render: (_, r) => (
              <>
                {r.values.assetCode}
                <br />
                {r.values.name}
              </>
            ),
          },
          ...fields.map((k) => ({
            key: k,
            width: 225,
            title: (
              <div>
                {columns[k]}
                <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
                  {fieldInput(
                    k,
                    uniform[k] || "",
                    (v) => setUniform({ ...uniform, [k]: v }),
                    "Semua",
                  )}
                  <Button
                    disabled={!uniform[k]?.trim()}
                    aria-label={"Terapkan " + columns[k] + " ke semua"}
                    onClick={() => change(k, uniform[k]!)}
                  >
                    Semua
                  </Button>
                </div>
              </div>
            ),
            render: (_: unknown, r: ImportRow) =>
              fieldInput(
                k,
                r.values[k] || "",
                (v) => change(k, v, r.line),
                r.values.assetCode!,
              ),
          })),
        ]}
      />
    </>
  );
}

export function MatchMaster({
  row,
  catalog,
  apply,
  close,
}: {
  row: ImportRow;
  catalog: Catalog;
  apply: (r: ImportRow) => void;
  close: () => void;
}) {
  const [values, setValues] = useState(row.values);
  return (
    <Modal
      open
      title={"Cocokkan master · Baris " + row.line}
      onCancel={close}
      onOk={() => apply({ ...row, values })}
      okText="Periksa ulang"
      cancelText="Batal"
    >
      <div className="stack">
        <p>
          Pilih data aktif untuk mengganti isian. Pertahankan nama yang belum
          terdaftar untuk membuatnya saat konfirmasi.
        </p>
        {(Object.keys(masterCodes) as Kind[]).map((k) => {
          const code = masterCodes[k];
          const parent = k === "type" ? catalog.category : catalog.branch;
          return (
            <label key={k}>
              {columns[k]} · {values[k] || "—"} {values[code]}
              <Select
                style={{ width: "100%" }}
                aria-label={columns[k]}
                showSearch={{ optionFilterProp: "label" }}
                placeholder="Pilih master yang ada"
                options={catalog[k]
                  .filter((e) => e.isActive)
                  .map((e) => ({
                    value: e.id,
                    label: [
                      e.name,
                      e.code,
                      parent.find((p) => p.id === e.parent)?.name,
                    ]
                      .filter(Boolean)
                      .join(" · "),
                  }))}
                onChange={(id) => {
                  const match = catalog[k].find((e) => e.id === id)!;
                  setValues({
                    ...values,
                    [k]: match.name,
                    [code]: match.code ?? undefined,
                  });
                }}
              />
            </label>
          );
        })}
      </div>
    </Modal>
  );
}
