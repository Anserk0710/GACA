"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import AddIcon from "@mui/icons-material/Add";
import ArchiveOutlinedIcon from "@mui/icons-material/ArchiveOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControl from "@mui/material/FormControl";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import SearchIcon from "@mui/icons-material/Search";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";

import {
  BaseDataGrid,
  type BaseDataGridColumn,
} from "@/components/datagrid/BaseDataGrid";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { AssetConditionChip, AssetStatusChip } from "@/features/assets/components/AssetChips";
import {
  archiveAsset,
  getAssets,
  type AssetRow,
} from "@/features/assets/actions";
import {
  assetConditionOptions,
  assetStatusOptions,
  type AssetListQueryInput,
} from "@/features/assets/schemas";
import type { AssetFormOptions } from "@/features/assets/options/actions";
import type { SortDirection } from "@/types/datagrid";

type AssetsClientProps = {
  initialRows: AssetRow[];
  initialTotal: number;
  options: AssetFormOptions;
  canManage: boolean;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
  }).format(new Date(value));
}

export function AssetsClient({
  initialRows,
  initialTotal,
  options,
  canManage,
}: AssetsClientProps) {
  const router = useRouter();

  const [rows, setRows] = useState(initialRows);
  const [rowCount, setRowCount] = useState(initialTotal);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [orderBy, setOrderBy] = useState("createdAt");
  const [order, setOrder] = useState<SortDirection>("desc");

  const [branchId, setBranchId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [typeId, setTypeId] = useState("");
  const [status, setStatus] = useState<AssetListQueryInput["status"]>("");
  const [condition, setCondition] = useState<AssetListQueryInput["condition"]>("");

  const [error, setError] = useState("");
  const [assetToArchive, setAssetToArchive] = useState<AssetRow | null>(null);
  const [isPending, startTransition] = useTransition();

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    severity: "success" | "error";
    message: string;
  }>({
    open: false,
    severity: "success",
    message: "",
  });

  const filteredTypeOptions = useMemo(() => {
    if (!categoryId) return options.types;

    return options.types.filter((option) => option.categoryId === categoryId);
  }, [categoryId, options.types]);

  const refreshRows = useCallback(() => {
    startTransition(() => {
      void (async () => {
        try {
          setError("");

          const query: AssetListQueryInput = {
            page,
            pageSize,
            search,
            orderBy,
            order,
            branchId,
            categoryId,
            typeId,
            status,
            condition,
          };

          const result = await getAssets(query);

          setRows(result.rows);
          setRowCount(result.total);
        } catch {
          setError("Gagal memuat data asset.");
        }
      })();
    });
  }, [
    branchId,
    categoryId,
    condition,
    order,
    orderBy,
    page,
    pageSize,
    search,
    status,
    typeId,
  ]);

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

  function resetPage() {
    setPage(0);
  }

  function showSuccess(message: string) {
    setSnackbar({ open: true, severity: "success", message });
  }

  function showError(message: string) {
    setSnackbar({ open: true, severity: "error", message });
  }

  function handleArchive() {
    if (!assetToArchive) return;

    startTransition(() => {
      void (async () => {
        const result = await archiveAsset(assetToArchive.id);

        if (!result.success) {
          showError(result.message);
          return;
        }

        showSuccess(result.message);
        setAssetToArchive(null);
        refreshRows();
      })();
    });
  }

  const columns = useMemo<BaseDataGridColumn<AssetRow>[]>(
    () => [
      {
        field: "assetCode",
        headerName: "Kode Asset",
        minWidth: 190,
        sortable: true,
      },
      {
        field: "name",
        headerName: "Nama Asset",
        minWidth: 220,
        sortable: true,
      },
      {
        field: "categoryCode",
        headerName: "Kategori",
        minWidth: 110,
      },
      {
        field: "typeCode",
        headerName: "Type",
        minWidth: 110,
      },
      {
        field: "currentBranchCode",
        headerName: "Cabang",
        minWidth: 110,
      },
      {
        field: "currentLocationName",
        headerName: "Lokasi",
        minWidth: 160,
      },
      {
        field: "currentPicName",
        headerName: "PIC",
        minWidth: 170,
      },
      {
        field: "status",
        headerName: "Status",
        minWidth: 150,
        sortable: true,
        renderCell: (row) => <AssetStatusChip status={row.status} />,
      },
      {
        field: "condition",
        headerName: "Kondisi",
        minWidth: 140,
        sortable: true,
        renderCell: (row) => <AssetConditionChip condition={row.condition} />,
      },
      {
        field: "createdAt",
        headerName: "Dibuat",
        minWidth: 130,
        sortable: true,
        renderCell: (row) => formatDate(row.createdAt),
      },
      {
        field: "actions",
        headerName: "Aksi",
        minWidth: 150,
        align: "center",
        renderCell: (row) => (
          <Stack 
          direction="row" 
          spacing={0.5} 
          sx= {{
            justifyContent: "center",
            }}
            >
            <Tooltip title="Detail">
              <IconButton
                size="small"
                onClick={() => router.push(`/assets/${row.id}`)}
              >
                <VisibilityOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            {canManage ? (
              <Tooltip title="Edit">
                <IconButton
                  size="small"
                  onClick={() => router.push(`/assets/${row.id}/edit`)}
                >
                  <EditOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            ) : null}

            {canManage ? (
              <Tooltip title="Arsipkan">
                <IconButton
                  size="small"
                  color="error"
                  onClick={() => setAssetToArchive(row)}
                  disabled={row.status === "ARCHIVED"}
                >
                  <ArchiveOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            ) : null}
          </Stack>
        ),
      },
    ],
    [canManage, router],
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
        <Stack spacing={2}>
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={2}
            sx={{ 
            alignItems: { 
                xs: "stretch", 
                md: "center" 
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
              placeholder="Cari kode, nama, serial, lokasi, PIC..."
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

            {canManage ? (
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => router.push("/assets/create")}
              >
                Tambah Asset
              </Button>
            ) : null}
          </Stack>

          <Box
            sx={{
              display: "grid",
              gap: 2,
              gridTemplateColumns: {
                xs: "1fr",
                md: "repeat(5, minmax(0, 1fr))",
              },
            }}
          >
            <FormControl size="small">
              <TextField
                select
                size="small"
                label="Cabang"
                value={branchId}
                onChange={(event) => {
                  setBranchId(event.target.value);
                  resetPage();
                }}
              >
                <MenuItem value="">Semua</MenuItem>
                {options.branches.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
            </FormControl>

            <FormControl size="small">
              <TextField
                select
                size="small"
                label="Kategori"
                value={categoryId}
                onChange={(event) => {
                  setCategoryId(event.target.value);
                  setTypeId("");
                  resetPage();
                }}
              >
                <MenuItem value="">Semua</MenuItem>
                {options.categories.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
            </FormControl>

            <FormControl size="small">
              <TextField
                select
                size="small"
                label="Type"
                value={typeId}
                onChange={(event) => {
                  setTypeId(event.target.value);
                  resetPage();
                }}
              >
                <MenuItem value="">Semua</MenuItem>
                {filteredTypeOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
            </FormControl>

            <FormControl size="small">
              <TextField
                select
                size="small"
                label="Status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as AssetListQueryInput["status"]);
                  resetPage();
                }}
              >
                <MenuItem value="">Semua</MenuItem>
                {assetStatusOptions.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
            </FormControl>

            <FormControl size="small">
              <TextField
                select
                size="small"
                label="Kondisi"
                value={condition}
                onChange={(event) => {
                  setCondition(event.target.value as AssetListQueryInput["condition"]);
                  resetPage();
                }}
              >
                <MenuItem value="">Semua</MenuItem>
                {assetConditionOptions.map((option) => (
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

      <ConfirmDialog
        open={Boolean(assetToArchive)}
        title="Arsipkan asset?"
        description={
          assetToArchive
            ? `Asset ${assetToArchive.assetCode} akan diubah status menjadi Archived.`
            : "Asset akan diarsipkan."
        }
        confirmText="Arsipkan"
        loading={isPending}
        onClose={() => setAssetToArchive(null)}
        onConfirm={handleArchive}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((current) => ({ ...current, open: false }))}
      >
        <Alert severity={snackbar.severity} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Stack>
  );
}