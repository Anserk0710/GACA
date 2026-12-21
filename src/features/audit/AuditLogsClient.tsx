"use client";
import { Button, Descriptions, Drawer, Input, Select, Tag } from "antd";
import { EyeIcon } from "@phosphor-icons/react/dist/csr/Eye";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlass";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import type { AuditAction } from "@/generated/prisma/client";

import {
  BaseDataGrid,
  type BaseDataGridColumn,
} from "@/components/datagrid/BaseDataGrid";
import {
  getAuditLogs,
  type AuditLogQuery,
  type AuditLogRow,
} from "@/features/audit/actions";
import type { SortDirection } from "@/types/datagrid";

type AuditLogsClientProps = {
  initialRows: AuditLogRow[];
  initialTotal: number;
  tableOptions: string[];
};

const actionOptions: AuditAction[] = [
  "CREATE",
  "UPDATE",
  "DELETE",
  "LOGIN",
  "LOGOUT",
  "APPROVE",
  "REJECT",
  "UPLOAD",
  "DOWNLOAD",
  "EXPORT",
  "IMPORT",
  "GENERATE_QR",
  "GENERATE_PDF",
];

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatJson(value: unknown) {
  if (value === null || value === undefined) {
    return "-";
  }

  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function getActionColor(action: AuditAction) {
  if (action === "CREATE") return "success";
  if (action === "UPDATE") return "processing";
  if (action === "DELETE") return "error";
  if (action === "LOGIN" || action === "LOGOUT") return "default";
  if (action === "APPROVE") return "success";
  if (action === "REJECT") return "error";
  if (action === "IMPORT" || action === "EXPORT") return "warning";

  return "default";
}

export function AuditLogsClient({
  initialRows,
  initialTotal,
  tableOptions,
}: AuditLogsClientProps) {
  const [rows, setRows] = useState(initialRows);
  const [rowCount, setRowCount] = useState(initialTotal);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [action, setAction] = useState<AuditAction | "">("");
  const [tableName, setTableName] = useState("");
  const [orderBy, setOrderBy] = useState("createdAt");
  const [order, setOrder] = useState<SortDirection>("desc");
  const [error, setError] = useState("");
  const [selectedLog, setSelectedLog] = useState<AuditLogRow | null>(null);
  const [isPending, startTransition] = useTransition();

  const refreshRows = useCallback(() => {
    startTransition(async () => {
      try {
        setError("");

        const query: AuditLogQuery = {
          page,
          pageSize,
          search,
          orderBy,
          order,
          action,
          tableName,
        };

        const result = await getAuditLogs(query);

        setRows(result.rows);
        setRowCount(result.total);
      } catch {
        setError("Gagal memuat audit logs.");
      }
    });
  }, [action, order, orderBy, page, pageSize, search, tableName]);

  useEffect(() => {
    refreshRows();
  }, [refreshRows]);

  function handleSortChange(field: string) {
    if (orderBy === field) {
      setOrder((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }

    setOrderBy(field);
    setOrder("asc");
  }

  function resetFilter() {
    setSearch("");
    setAction("");
    setTableName("");
    setPage(0);
  }

  const columns = useMemo<BaseDataGridColumn<AuditLogRow>[]>(
    () => [
      {
        field: "createdAt",
        headerName: "Waktu",
        minWidth: 180,
        sortable: true,
        renderCell: (row) => formatDateTime(row.createdAt),
      },
      {
        field: "action",
        headerName: "Action",
        minWidth: 170,
        sortable: true,
        renderCell: (row) => (
          <Tag color={getActionColor(row.action)}>{row.action}</Tag>
        ),
      },
      {
        field: "tableName",
        headerName: "Table",
        minWidth: 160,
        sortable: true,
      },
      {
        field: "recordId",
        headerName: "Record ID",
        minWidth: 230,
        sortable: true,
      },
      {
        field: "userName",
        headerName: "Pengguna",
        minWidth: 220,
        renderCell: (row) => {
          if (!row.userName && !row.userEmail) return "-";

          return (
            <div>
              <strong>{row.userName ?? "-"}</strong>
              <br />
              <small className="muted">{row.userEmail ?? "-"}</small>
            </div>
          );
        },
      },
      {
        field: "ipAddress",
        headerName: "Alamat IP",
        minWidth: 150,
        sortable: true,
      },
      {
        field: "userAgent",
        headerName: "Peramban",
        minWidth: 280,
        renderCell: (row) => (
          <div
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
            title={row.userAgent ?? ""}
          >
            {row.userAgent ?? "-"}
          </div>
        ),
      },
      {
        field: "detail",
        headerName: "Detail",
        minWidth: 90,
        align: "center",
        renderCell: (row) => (
          <Button
            type="text"
            aria-label="Detail audit"
            icon={<EyeIcon size={18} />}
            onClick={() => setSelectedLog(row)}
          />
        ),
      },
    ],
    [],
  );

  return (
    <div className="panel">
      <div className="toolbar">
        <Input
          className="search"
          allowClear
          prefix={<MagnifyingGlassIcon size={18} />}
          placeholder="Cari tabel, ID, pengguna, IP, peramban"
          aria-label="Cari aktivitas"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
        />
        <Select
          aria-label="Aksi"
          style={{ minWidth: 160, flex: 1 }}
          placeholder="Semua aksi"
          allowClear
          value={action || undefined}
          options={actionOptions.map((value) => ({ value, label: value }))}
          onChange={(v) => {
            setAction(v ?? "");
            setPage(0);
          }}
        />
        <Select
          aria-label="Tabel"
          style={{ minWidth: 160, flex: 1 }}
          placeholder="Semua tabel"
          allowClear
          value={tableName || undefined}
          options={tableOptions.map((value) => ({ value, label: value }))}
          onChange={(v) => {
            setTableName(v ?? "");
            setPage(0);
          }}
        />
        <Button onClick={resetFilter}>Reset filter</Button>
      </div>
      <BaseDataGrid
        columns={columns}
        rows={rows}
        rowCount={rowCount}
        page={page}
        pageSize={pageSize}
        loading={isPending}
        error={error}
        emptyMessage="Belum ada catatan aktivitas."
        orderBy={orderBy}
        order={order}
        onSortChange={handleSortChange}
        onPageChange={setPage}
        onPageSizeChange={(value) => {
          setPageSize(value);
          setPage(0);
        }}
      />

      <Drawer
        open={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        size={620}
        title="Detail aktivitas"
      >
        {selectedLog && (
          <div className="stack">
            <Descriptions
              column={1}
              bordered
              size="small"
              items={Object.entries({
                Waktu: formatDateTime(selectedLog.createdAt),
                Aksi: selectedLog.action,
                Tabel: selectedLog.tableName,
                "ID data": selectedLog.recordId,
                Pengguna: selectedLog.userName,
                Email: selectedLog.userEmail,
                "Alamat IP": selectedLog.ipAddress,
                Peramban: selectedLog.userAgent,
              }).map(([label, value]) => ({
                key: label,
                label,
                children: value ?? "-",
              }))}
            />
            <h3>Sebelum</h3>
            <pre>{formatJson(selectedLog.oldValue)}</pre>
            <h3>Sesudah</h3>
            <pre>{formatJson(selectedLog.newValue)}</pre>
          </div>
        )}
      </Drawer>
    </div>
  );
}
