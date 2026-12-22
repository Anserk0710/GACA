"use client";
import { App, Alert, Button, Form, Input, Select, Modal } from "antd";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { AssetFormOptions } from "@/features/assets/options/actions";
import type { Unit } from "./data";
import { saveApar } from "./actions";
import type { ActionResult } from "@/types/action-result";

export type Options = Pick<
  AssetFormOptions,
  "branches" | "locations" | "employees"
>;
export function useSave() {
  const { message } = App.useApp();
  const [busy, start] = useTransition();
  const [error, setError] = useState("");
  function submit(
    run: () => Promise<ActionResult<string>>,
    onDone: (id: string) => void,
  ) {
    setError("");
    start(async () => {
      try {
        const result = await run();
        if (!result.success) {
          setError(result.message);
          return;
        }
        message.success(result.message);
        onDone(result.data);
      } catch {
        setError("Gagal menyimpan. Periksa koneksi dan coba lagi.");
      }
    });
  }
  return { busy, submit, error, setError };
}
const required = [{ required: true, message: "Wajib diisi." }];
export function AparForm({
  unit,
  options,
  available = [],
  day,
  onClose,
}: {
  unit?: Unit;
  options?: Options;
  available?: Unit[];
  day: string;
  onClose: () => void;
}) {
  const [form] = Form.useForm();
  const [updatedAt] = useState(unit?.updatedAt);
  const router = useRouter();
  const { busy, submit, error } = useSave();
  const branch = Form.useWatch("currentBranchId", form);
  const existing = Form.useWatch("assetId", form);
  const selected = unit ?? available.find((u) => u.id === existing);
  return (
    <Modal
      open
      onCancel={onClose}
      title={unit ? "Detail APAR" : "Tambah APAR"}
      width={720}
      footer={null}
      mask={{ closable: !busy }}
      closable={!busy}
      keyboard={!busy}
    >
      <Form
        form={form}
        layout="vertical"
        disabled={busy}
        initialValues={{
          name: "APAR",
          mediaType: unit?.mediaType,
          capacity: unit?.capacity,
          placement: unit?.placement,
          expiryDate: unit?.expiry,
          nextInspectionDate: unit?.next || day,
        }}
        onFinish={(values) =>
          submit(
            () => saveApar({ ...values, assetId: selected?.id, updatedAt }),
            (id) => {
              onClose();
              if (!unit) router.push("/apar/" + id);
            },
          )
        }
      >
        {!unit && available.length > 0 && (
          <Form.Item name="assetId" label="Sudah ada di Daftar Aset?">
            <Select
              allowClear
              placeholder="Buat aset baru"
              showSearch={{ optionFilterProp: "label" }}
              options={available.map((u) => ({
                value: u.id,
                label: u.code + " · " + u.name,
              }))}
            />
          </Form.Item>
        )}
        {selected ? (
          <p className="asset-code">
            {selected.code} · {selected.name}
          </p>
        ) : (
          options && (
            <>
              <Alert
                type="info"
                title="Kategori APAR dan tipe Tabung APAR otomatis terdaftar di Daftar Aset dengan satu kode."
              />
              <div className="fields">
                <Form.Item label="Nama aset" name="name" rules={required}>
                  <Input maxLength={191} />
                </Form.Item>
                <Form.Item label="Nomor seri tabung" name="serialNumber">
                  <Input maxLength={191} />
                </Form.Item>
                <Form.Item
                  label="Cabang"
                  name="currentBranchId"
                  rules={required}
                >
                  <Select
                    options={options.branches}
                    onChange={() =>
                      form.setFieldsValue({
                        currentLocationId: undefined,
                        currentPicEmployeeId: undefined,
                      })
                    }
                  />
                </Form.Item>
                <Form.Item
                  label="Lokasi"
                  name="currentLocationId"
                  rules={required}
                >
                  <Select
                    disabled={!branch || busy}
                    options={options.locations.filter(
                      (o) => o.branchId === branch,
                    )}
                  />
                </Form.Item>
                <Form.Item label="PIC aset" name="currentPicEmployeeId">
                  <Select
                    allowClear
                    showSearch={{ optionFilterProp: "label" }}
                    disabled={!branch || busy}
                    options={options.employees.filter(
                      (o) => o.branchId === branch,
                    )}
                  />
                </Form.Item>
              </div>
            </>
          )
        )}
        <div className="fields">
          <Form.Item label="Media" name="mediaType" rules={required}>
            <Input maxLength={191} placeholder="Powder, CO₂, Foam" />
          </Form.Item>
          <Form.Item label="Kapasitas" name="capacity" rules={required}>
            <Input maxLength={191} placeholder="6 kg" />
          </Form.Item>
          <Form.Item
            label="Penempatan"
            name="placement"
            className="wide"
            rules={required}
          >
            <Input maxLength={191} placeholder="Samping pintu masuk" />
          </Form.Item>
          <Form.Item
            label="Masa berlaku hingga"
            name="expiryDate"
            rules={required}
          >
            <Input type="date" min="1000-01-01" max="9999-12-31" />
          </Form.Item>
          <Form.Item
            label="Inspeksi berikut"
            name="nextInspectionDate"
            rules={required}
          >
            <Input
              type="date"
              min={unit?.last || "1000-01-01"}
              max="9999-12-31"
            />
          </Form.Item>
        </div>
        {error && <Alert type="error" title={error} />}
        <div className="actions">
          <Button onClick={onClose}>Batal</Button>
          <Button type="primary" htmlType="submit" loading={busy}>
            Simpan APAR
          </Button>
        </div>
      </Form>
    </Modal>
  );
}
