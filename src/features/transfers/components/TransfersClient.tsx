"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControl from "@mui/material/FormControl";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";

import type { TransferStatus } from "@/generated/prisma/client";
import {
  BaseDataGrid,
  type BaseDataGridColumn,
} from "@/components/datagrid/BaseDataGrid";
import { getTransfers, type TransferRow } from "@/features/transfers/actions";
import { TransferStatusChip } from "@/features/transfers/components/TransferChips";
import {
  transferStatusOptions,
  type TransferListQueryInput,
} from "@/features/transfers/schemas";
import type { SortDirection } from "@/types/datagrid";

type TransfersClientProps = {
  initialRows: TransferRow[];
  initialTotal: number;
  canCreate: boolean;
};

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function TransfersClient({
  initialRows,
  initialTotal,
  canCreate,
}: TransfersClientProps) {
  const router = useRouter();

  const [rows, setRows] = useState(initialRows);
  const [rowCount, setRowCount] = useState(initialTotal);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<TransferStatus | "">("");

  const [orderBy, setOrderBy] = useState("requestedAt");
  const [order, setOrder] = useState<SortDirection>("desc");

  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const refreshRows = useCallback(() => {
    startTransition(() => {
      void (async () => {
        try {
          setError("");

          const query: TransferListQueryInput = {
            page,
            pageSize,
            search,
            orderBy,
            order,
            status,
          };

          const result = await getTransfers(query);

          setRows(result.rows);
          setRowCount(result.total);
        } catch {
          setError("Gagal memuat data transfer.");
        }
      })();
    });
  }, [order, orderBy, page, pageSize, search, status]);

  useEffect(() => {
    refreshRows();
  }, [refreshRows]);

  function resetPage() {
    setPage(0);
  }

  function handleSortChange(field: string) {
    if (orderBy === field) {
      setOrder((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }

    setOrderBy(field);
    setOrder("asc");
  }

  const columns = useMemo<BaseDataGridColumn<TransferRow>[]>(
    () => [
      {
        field: "transferNumber",
        headerName: "No. Transfer",
        minWidth: 170,
        sortable: true,
      },
      {
        field: "assetCode",
        headerName: "Asset",
        minWidth: 220,
        renderCell: (row) => `${row.assetCode} - ${row.assetName}`,
      },
      {
        field: "status",
        headerName: "Status",
        minWidth: 160,
        sortable: true,
        renderCell: (row) => <TransferStatusChip status={row.status} />,
      },
      {
        field: "fromBranchName",
        headerName: "Dari Cabang",
        minWidth: 180,
      },
      {
        field: "toBranchName",
        headerName: "Ke Cabang",
        minWidth: 180,
      },
      {
        field: "fromPicName",
        headerName: "PIC Lama",
        minWidth: 180,
      },
      {
        field: "toPicName",
        headerName: "PIC Baru",
        minWidth: 180,
      },
      {
        field: "requestedByName",
        headerName: "Requester",
        minWidth: 160,
      },
      {
        field: "requestedAt",
        headerName: "Tanggal Request",
        minWidth: 180,
        sortable: true,
        renderCell: (row) => formatDateTime(row.requestedAt),
      },
      {
        field: "actions",
        headerName: "Aksi",
        minWidth: 90,
        align: "center",
        renderCell: (row) => (
          <Tooltip title="Detail">
            <IconButton
              size="small"
              onClick={() => router.push(`/transfers/${row.id}`)}
            >
              <VisibilityOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        ),
      },
    ],
    [router],
  );

  return (
    <Stack spacing={2}>
      <Paper variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
        <Stack spacing={2}>
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={2}
            sx={{
              alignItems: {
                xs: "stretch",
                md: "center",
              },
              justifyContent: "space-between",
            }}
          >
            <TextField
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                resetPage();
              }}
              placeholder="Cari nomor transfer, asset, requester..."
              size="small"
              sx={{ width: { xs: "100%", md: 420 } }}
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

            {canCreate ? (
              <Button
                component={Link}
                href="/transfers/create"
                variant="contained"
                startIcon={<AddIcon />}
              >
                Request Transfer
              </Button>
            ) : null}
          </Stack>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "260px" },
              gap: 2,
            }}
          >
            <FormControl size="small">
              <TextField
                select
                size="small"
                label="Status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as TransferStatus | "");
                  resetPage();
                }}
              >
                <MenuItem value="">Semua Status</MenuItem>
                {transferStatusOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
            </FormControl>
          </Box>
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
        orderBy={orderBy}
        order={order}
        onSortChange={handleSortChange}
        onPageChange={setPage}
        onPageSizeChange={(value) => {
          setPageSize(value);
          resetPage();
        }}
      />
    </Stack>
  );
}