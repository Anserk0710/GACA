"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import type { AuditAction } from "@/generated/prisma/client";

import VisibilityIcon from "@mui/icons-material/Visibility";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import SearchIcon from "@mui/icons-material/Search";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { BaseDataGrid, type BaseDataGridColumn } from "@/components/datagrid/BaseDataGrid";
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
  "TRANSFER_REQUEST",
  "TRANSFER_RELEASE",
  "TRANSFER_RECEIVE",
  "INCIDENT_REPORT",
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
  if (action === "UPDATE") return "info";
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
    startTransition(() => {
      void (async () => {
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
      })();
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
          <Chip
            label={row.action}
            size="small"
            color={getActionColor(row.action)}
            variant={row.action === "DELETE" ? "filled" : "outlined"}
          />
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
        headerName: "User",
        minWidth: 220,
        renderCell: (row) => {
          if (!row.userName && !row.userEmail) return "-";

          return (
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {row.userName ?? "-"}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {row.userEmail ?? "-"}
              </Typography>
            </Box>
          );
        },
      },
      {
        field: "ipAddress",
        headerName: "IP Address",
        minWidth: 150,
        sortable: true,
      },
      {
        field: "userAgent",
        headerName: "User Agent",
        minWidth: 280,
        renderCell: (row) => (
          <Typography
            variant="body2"
            title={row.userAgent ?? ""}
            sx={{
              maxWidth: 260,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {row.userAgent ?? "-"}
          </Typography>
        ),
      },
      {
        field: "detail",
        headerName: "Detail",
        minWidth: 90,
        align: "center",
        renderCell: (row) => (
          <IconButton
            size="small"
            aria-label="Lihat detail audit log"
            onClick={() => setSelectedLog(row)}
          >
            <VisibilityIcon fontSize="small" />
          </IconButton>
        ),
      },
    ],
    [],
  );

  return (
    <Stack spacing={2}>
      <Paper
        variant="outlined"
        sx={{
          p: 2,
          borderRadius: 3,
        }}
      >
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
          sx={{
            alignItems: {
              xs: "stretch",
              md: "center",
            },
          }}
        >
          <TextField
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
            placeholder="Cari table, record, user, IP, user agent..."
            size="small"
            sx={{ minWidth: { md: 360 } }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />

          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel id="audit-action-filter-label">Action</InputLabel>
            <Select
              labelId="audit-action-filter-label"
              label="Action"
              value={action}
              onChange={(event) => {
                setAction(event.target.value as AuditAction | "");
                setPage(0);
              }}
            >
              <MenuItem value="">Semua Action</MenuItem>
              {actionOptions.map((item) => (
                <MenuItem key={item} value={item}>
                  {item}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel id="audit-table-filter-label">Table</InputLabel>
            <Select
              labelId="audit-table-filter-label"
              label="Table"
              value={tableName}
              onChange={(event) => {
                setTableName(event.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="">Semua Table</MenuItem>
              {tableOptions.map((item) => (
                <MenuItem key={item} value={item}>
                  {item}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Box sx={{ flexGrow: 1 }} />

          <Button variant="outlined" onClick={resetFilter}>
            Reset Filter
          </Button>
        </Stack>
      </Paper>

      <BaseDataGrid
        columns={columns}
        rows={rows}
        rowCount={rowCount}
        page={page}
        pageSize={pageSize}
        loading={isPending}
        error={error}
        emptyMessage="Audit log belum tersedia."
        orderBy={orderBy}
        order={order}
        onSortChange={handleSortChange}
        onPageChange={setPage}
        onPageSizeChange={(value) => {
          setPageSize(value);
          setPage(0);
        }}
      />

      <Dialog
        open={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        fullWidth
        maxWidth="md"
      >
        <DialogTitle>Detail Audit Log</DialogTitle>

        <DialogContent dividers>
          {selectedLog ? (
            <Stack spacing={2}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Waktu
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {formatDateTime(selectedLog.createdAt)}
                </Typography>
              </Box>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    Action
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {selectedLog.action}
                  </Typography>
                </Box>

                <Box sx={{ flex: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    Table
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {selectedLog.tableName}
                  </Typography>
                </Box>

                <Box sx={{ flex: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    Record ID
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {selectedLog.recordId ?? "-"}
                  </Typography>
                </Box>
              </Stack>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    User
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {selectedLog.userName ?? "-"}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {selectedLog.userEmail ?? "-"}
                  </Typography>
                </Box>

                <Box sx={{ flex: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    IP Address
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {selectedLog.ipAddress ?? "-"}
                  </Typography>
                </Box>
              </Stack>

              <Box>
                <Typography variant="caption" color="text.secondary">
                  User Agent
                </Typography>
                <Typography variant="body2" sx={{ wordBreak: "break-word" }}>
                  {selectedLog.userAgent ?? "-"}
                </Typography>
              </Box>

              <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 800 }}>
                    Old Value
                  </Typography>
                  <Box
                    component="pre"
                    sx={{
                      m: 0,
                      p: 2,
                      borderRadius: 2,
                      bgcolor: "grey.100",
                      overflow: "auto",
                      maxHeight: 360,
                      fontSize: 12,
                    }}
                  >
                    {formatJson(selectedLog.oldValue)}
                  </Box>
                </Box>

                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 800 }}>
                    New Value
                  </Typography>
                  <Box
                    component="pre"
                    sx={{
                      m: 0,
                      p: 2,
                      borderRadius: 2,
                      bgcolor: "grey.100",
                      overflow: "auto",
                      maxHeight: 360,
                      fontSize: 12,
                    }}
                  >
                    {formatJson(selectedLog.newValue)}
                  </Box>
                </Box>
              </Stack>
            </Stack>
          ) : null}
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setSelectedLog(null)}>Tutup</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}