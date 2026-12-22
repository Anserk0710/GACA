"use client";
import { useState } from "react";
import { App, Alert, Button, Input, Modal, Table, Tag } from "antd";
import { useRouter } from "next/navigation";
import { batchDetails, batchHistory, undoBatch } from "./actions";
import { BatchResults } from "./BatchResults";
import { modes, type Mode } from "./excel";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

type History = Awaited<ReturnType<typeof batchHistory>>;
type Batch = History["rows"][number];
const title = (row: Batch) =>
  row.moduleName === "assets:rollback"
    ? "Rollback"
    : modes[row.moduleName.slice(7) as Mode];

export function BatchHistory({
  history,
  page,
  canUndo,
}: {
  history: History;
  page: number;
  canUndo: boolean;
}) {
  const router = useRouter();
  const { message } = App.useApp();
  const [current, setCurrent] = useState<Batch>();
  const [records, setRecords] = useState<
    Awaited<ReturnType<typeof batchDetails>>
  >([]);
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  async function show(row: Batch) {
    setBusy(true);
    try {
      setRecords(await batchDetails(row.id));
      setCurrent(row);
      setReason("");
    } catch {
      message.error("Gagal membuka detail batch.");
    } finally {
      setBusy(false);
    }
  }
  async function undo() {
    if (!current) return;
    setBusy(true);
    try {
      const response = await undoBatch(current.id, reason);
      if (response.error) {
        message.error(response.error);
        return;
      }
      setRecords(
        response.results!.map((result) => ({
          result,
          reason,
          values: undefined,
        })),
      );
      setCurrent({
        ...current,
        id: response.id!,
        moduleName: "assets:rollback",
        fileName: current.id,
      });
      router.refresh();
    } catch {
      message.error("Periksa riwayat sebelum mencoba kembali.");
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  }
  const allowed =
    canUndo &&
    current &&
    current.successRows > 0 &&
    !current.reversed &&
    current.moduleName !== "assets:rollback" &&
    new Date().getTime() - current.createdAt.getTime() < 30 * 86400000;
  return (
    <>
      <Table<Batch>
        rowKey="id"
        dataSource={history.rows}
        loading={busy && !current}
        scroll={{ x: 900 }}
        pagination={{
          current: page,
          pageSize: 20,
          total: history.total,
          showSizeChanger: false,
          onChange: (p) => router.push("/assets/batches?page=" + p),
        }}
        columns={[
          {
            title: "Waktu (WITA)",
            render: (_, r) =>
              r.createdAt.toLocaleString("id-ID", {
                timeZone: "Asia/Makassar",
              }),
          },
          {
            title: "Aktivitas",
            render: (_, r) => (
              <>
                {title(r)} {r.reversed && <Tag>Sudah di-rollback</Tag>}
                <br />
                {r.fileName}
              </>
            ),
          },
          { title: "Pengguna", render: (_, r) => r.createdByUser?.name ?? "—" },
          { title: "Total", dataIndex: "totalRows" },
          { title: "Berhasil", dataIndex: "successRows" },
          { title: "Gagal", dataIndex: "failedRows" },
          {
            title: "Dilewati",
            render: (_, r) => r.totalRows - r.successRows - r.failedRows,
          },
          {
            title: "",
            render: (_, r) => <Button onClick={() => show(r)}>Detail</Button>,
          },
        ]}
      />
      {current && (
        <Modal
          open
          width={1100}
          title={title(current) + " · " + current.fileName}
          onCancel={() => !busy && setCurrent(undefined)}
          footer={null}
        >
          <div className="stack">
            <p>ID batch · {current.id}</p>
            <p>Alasan · {records[0]?.reason || "—"}</p>
            <BatchResults records={records} />
            {allowed && (
              <>
                <Alert
                  type="warning"
                  title="Rollback mengembalikan aset lama dan mengarsipkan aset baru. Aset yang berubah akan dilewati. Master data tetap tersimpan."
                />
                <Input
                  aria-label="Alasan rollback"
                  placeholder="Alasan rollback (wajib)"
                  maxLength={191}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
                <Button
                  danger
                  disabled={!reason.trim() || busy}
                  onClick={() => setConfirm(true)}
                >
                  Rollback batch
                </Button>
              </>
            )}
          </div>
        </Modal>
      )}
      <ConfirmDialog
        open={confirm}
        loading={busy}
        title="Rollback batch?"
        description="Tindakan ini hanya bisa dijalankan sekali per batch."
        confirmText="Rollback"
        onConfirm={undo}
        onClose={() => setConfirm(false)}
      />
    </>
  );
}
