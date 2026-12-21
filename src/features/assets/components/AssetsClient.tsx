"use client";
import { App, Button, Input, Select, Tooltip } from "antd";
import { ArchiveIcon } from "@phosphor-icons/react/dist/csr/Archive";
import { EyeIcon } from "@phosphor-icons/react/dist/csr/Eye";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlass";
import { PencilSimpleIcon } from "@phosphor-icons/react/dist/csr/PencilSimple";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";

import {
  BaseDataGrid,
  type BaseDataGridColumn,
} from "@/components/datagrid/BaseDataGrid";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  AssetConditionChip,
  AssetStatusChip,
} from "@/features/assets/components/AssetChips";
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
  const [condition, setCondition] =
    useState<AssetListQueryInput["condition"]>("");

  const [error, setError] = useState("");
  const [assetToArchive, setAssetToArchive] = useState<AssetRow | null>(null);
  const [isPending, startTransition] = useTransition();

  const { message } = App.useApp();

  const filteredTypeOptions = useMemo(() => {
    if (!categoryId) return options.types;

    return options.types.filter((option) => option.categoryId === categoryId);
  }, [categoryId, options.types]);

  const refreshRows = useCallback(() => {
    startTransition(async () => {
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
        setError("Gagal memuat data aset.");
      }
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

  function handleArchive() {
    if (!assetToArchive) return;

    startTransition(async () => {
      const result = await archiveAsset(assetToArchive.id);

      if (!result.success) {
        message.error(result.message);
        return;
      }

      message.success(result.message);
      setAssetToArchive(null);
      refreshRows();
    });
  }

  const columns = useMemo<BaseDataGridColumn<AssetRow>[]>(
    () => [
      {
        field: "assetCode",
        headerName: "Kode aset",
        renderCell: (row) => (
          <a href={"/assets/" + row.id} className="asset-code">
            {row.assetCode}
          </a>
        ),
        minWidth: 244,
        sortable: true,
      },
      {
        field: "name",
        headerName: "Nama aset",
        minWidth: 220,
        sortable: true,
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
        field: "categoryCode",
        headerName: "Kategori",
        minWidth: 110,
      },
      {
        field: "typeCode",
        headerName: "Tipe",
        minWidth: 110,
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
          <div style={{ whiteSpace: "nowrap" }}>
            <Tooltip title="Detail">
              <Button
                type="text"
                aria-label="Detail aset"
                icon={<EyeIcon size={18} />}
                onClick={() => router.push("/assets/" + row.id)}
              />
            </Tooltip>
            {canManage && (
              <>
                <Tooltip title="Edit">
                  <Button
                    type="text"
                    aria-label="Edit aset"
                    icon={<PencilSimpleIcon size={18} />}
                    onClick={() => router.push("/assets/" + row.id + "/edit")}
                  />
                </Tooltip>
                <Tooltip title="Arsipkan">
                  <Button
                    type="text"
                    danger
                    aria-label="Arsipkan aset"
                    icon={<ArchiveIcon size={18} />}
                    onClick={() => setAssetToArchive(row)}
                    disabled={row.status === "ARCHIVED"}
                  />
                </Tooltip>
              </>
            )}
          </div>
        ),
      },
    ],
    [canManage, router],
  );
  return (
    <div className="panel">
      <div className="toolbar">
        <Input
          allowClear
          className="search"
          aria-label="Cari aset"
          prefix={<MagnifyingGlassIcon size={18} />}
          placeholder="Cari kode, nama, nomor seri, lokasi, atau PIC"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            resetPage();
          }}
        />
        {canManage && (
          <Button
            type="primary"
            icon={<PlusIcon size={18} />}
            onClick={() => router.push("/assets/create")}
          >
            Tambah aset
          </Button>
        )}
      </div>
      <div className="filters" style={{ padding: "0 16px 20px" }}>
        <Select
          aria-label="Cabang"
          placeholder="Cabang"
          allowClear
          showSearch={{ optionFilterProp: "label" }}
          options={options.branches}
          value={branchId || undefined}
          onChange={(v) => {
            setBranchId(v ?? "");
            resetPage();
          }}
        />
        <Select
          aria-label="Kategori"
          placeholder="Kategori"
          allowClear
          showSearch={{ optionFilterProp: "label" }}
          options={options.categories}
          value={categoryId || undefined}
          onChange={(v) => {
            setCategoryId(v ?? "");
            setTypeId("");
            resetPage();
          }}
        />
        <Select
          aria-label="Tipe"
          placeholder="Tipe"
          allowClear
          showSearch={{ optionFilterProp: "label" }}
          options={filteredTypeOptions}
          value={typeId || undefined}
          onChange={(v) => {
            setTypeId(v ?? "");
            resetPage();
          }}
        />
        <Select
          aria-label="Status"
          placeholder="Status"
          allowClear
          showSearch={{ optionFilterProp: "label" }}
          options={assetStatusOptions}
          value={status || undefined}
          onChange={(v) => {
            setStatus(v ?? "");
            resetPage();
          }}
        />
        <Select
          aria-label="Kondisi"
          placeholder="Kondisi"
          allowClear
          showSearch={{ optionFilterProp: "label" }}
          options={assetConditionOptions}
          value={condition || undefined}
          onChange={(v) => {
            setCondition(v ?? "");
            resetPage();
          }}
        />
      </div>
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
        title="Arsipkan aset?"
        description={
          assetToArchive
            ? `Aset ${assetToArchive.assetCode} akan diarsipkan.`
            : "Aset akan diarsipkan."
        }
        confirmText="Arsipkan"
        loading={isPending}
        onClose={() => setAssetToArchive(null)}
        onConfirm={handleArchive}
      />
    </div>
  );
}
