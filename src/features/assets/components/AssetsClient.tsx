"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Alert,
  App,
  Badge,
  Button,
  Checkbox,
  Drawer,
  Dropdown,
  Empty,
  Grid,
  Input,
  Pagination,
  Popover,
  Segmented,
  Select,
  Table,
  Tag,
  Tooltip,
  type InputRef,
  type MenuProps,
  type TableProps,
} from "antd";
import { ArchiveIcon } from "@phosphor-icons/react/dist/csr/Archive";
import { ArrowsDownUpIcon } from "@phosphor-icons/react/dist/csr/ArrowsDownUp";
import { CaretDownIcon } from "@phosphor-icons/react/dist/csr/CaretDown";
import { CaretUpIcon } from "@phosphor-icons/react/dist/csr/CaretUp";
import { DotsThreeVerticalIcon } from "@phosphor-icons/react/dist/csr/DotsThreeVertical";
import { DownloadSimpleIcon } from "@phosphor-icons/react/dist/csr/DownloadSimple";
import { EyeIcon } from "@phosphor-icons/react/dist/csr/Eye";
import { FunnelIcon } from "@phosphor-icons/react/dist/csr/Funnel";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlass";
import { MapPinIcon } from "@phosphor-icons/react/dist/csr/MapPin";
import { PencilSimpleIcon } from "@phosphor-icons/react/dist/csr/PencilSimple";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";
import { QrCodeIcon } from "@phosphor-icons/react/dist/csr/QrCode";
import { RowsIcon } from "@phosphor-icons/react/dist/csr/Rows";
import { SlidersHorizontalIcon } from "@phosphor-icons/react/dist/csr/SlidersHorizontal";
import { UserIcon } from "@phosphor-icons/react/dist/csr/User";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  archiveAsset,
  archiveAssetsBatch,
  getAssetSummary,
  getAssets,
  type AssetRow,
  type AssetSummaryCounts,
} from "@/features/assets/actions";
import {
  AssetConditionChip,
  AssetStatusChip,
} from "@/features/assets/components/AssetChips";
import { AssetQuickInspectDrawer } from "@/features/assets/components/AssetQuickInspectDrawer";
import { BatchQrPrintDialog } from "@/features/assets/components/BatchQrPrintDialog";
import type { AssetFormOptions } from "@/features/assets/options/actions";
import {
  assetConditionOptions,
  assetStatusOptions,
  NO_LOCATION,
  type AssetListQueryInput,
} from "@/features/assets/schemas";
import {
  formatAssetCondition,
  formatAssetStatus,
} from "@/features/assets/utils/asset-labels";
import {
  getBatchAssetQrLabels,
  type BatchAssetQrLabel,
} from "@/features/qr/actions";
import { logExport } from "@/features/reports/actions";
import { ImportDialog, exportTemplate } from "@/features/reports/ImportDialog";
import { templateRows } from "@/features/reports/actions";
import { hasPermission } from "@/features/auth/permissions";
import type { UserRole } from "@/generated/prisma/client";
import { downloadExcel, limit, type ImportRow } from "@/features/reports/excel";
import type { AssetCondition } from "@/generated/prisma/client";
import type { SortDirection } from "@/types/datagrid";
import styles from "./assets.module.css";

type AssetsClientProps = {
  initialRows: AssetRow[];
  initialTotal: number;
  initialSummary: AssetSummaryCounts;
  initialQuery: {
    page: number;
    pageSize: number;
    search: string;
    orderBy: string;
    order: SortDirection;
    branchId: string;
    locationIds: string[];
    categoryId: string;
    typeId: string;
    status: AssetListQueryInput["status"];
    condition: AssetListQueryInput["condition"];
    needsAttention: boolean;
  };
  options: AssetFormOptions;
  role: UserRole;
  canManage: boolean;
  canExport: boolean;
};

type DensityMode = "small" | "middle";

const DENSITY_STORAGE_KEY = "gaca.assets.density";

const CONDITION_DOT_COLORS: Record<AssetCondition, string> = {
  GOOD: "#14714f",
  FAIR: "#4688bd",
  NEED_REPAIR: "#905309",
  BROKEN: "#b52f36",
  LOST: "#647594",
};

const MOBILE_SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Terbaru dibuat" },
  { value: "createdAt:asc", label: "Terlama dibuat" },
  { value: "assetCode:asc", label: "Kode aset (A–Z)" },
  { value: "name:asc", label: "Nama aset (A–Z)" },
  { value: "status:asc", label: "Status" },
  { value: "condition:asc", label: "Kondisi" },
];

const EXPORT_HEADERS = [
  "Kode aset",
  "Nama aset",
  "Merek",
  "Model",
  "Nomor seri",
  "Jumlah unit",
  "Kategori",
  "Tipe",
  "Cabang",
  "Departemen",
  "Lokasi",
  "PIC",
  "Status",
  "Kondisi",
  "Dibuat",
];

function getInitials(name: string | null) {
  if (!name) return "—";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
  }).format(new Date(value));
}

function formatNumber(value: number) {
  return value.toLocaleString("id-ID");
}

function toExportRows(rows: AssetRow[]) {
  return rows.map((row) => [
    row.assetCode,
    row.name,
    row.brand ?? "",
    row.model ?? "",
    row.serialNumber ?? "",
    String(row.quantity),
    `${row.categoryCode} · ${row.categoryName}`,
    `${row.typeCode} · ${row.typeName}`,
    `${row.currentBranchCode} · ${row.currentBranchName}`,
    row.currentDepartmentName ?? "",
    row.currentLocationName ?? "",
    row.currentPicName ?? "",
    formatAssetStatus(row.status),
    formatAssetCondition(row.condition),
    formatDate(row.createdAt),
  ]);
}

function isEditableElement(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

function buildQueryString(params: AssetsClientProps["initialQuery"]) {
  const qs = new URLSearchParams();
  if (params.page > 0) qs.set("page", String(params.page));
  if (params.pageSize !== 10) qs.set("pageSize", String(params.pageSize));
  if (params.search) qs.set("search", params.search);
  if (params.orderBy !== "createdAt") qs.set("orderBy", params.orderBy);
  if (params.order !== "desc") qs.set("order", params.order);
  if (params.branchId) qs.set("branchId", params.branchId);
  for (const id of params.locationIds) qs.append("locationId", id);
  if (params.categoryId) qs.set("categoryId", params.categoryId);
  if (params.typeId) qs.set("typeId", params.typeId);
  if (params.status) qs.set("status", params.status);
  if (params.condition) qs.set("condition", params.condition);
  if (params.needsAttention) qs.set("needsAttention", "true");
  const str = qs.toString();
  return str ? `/assets?${str}` : "/assets";
}

export function AssetsClient({
  initialRows,
  initialTotal,
  initialSummary,
  initialQuery,
  options,
  role,
  canManage,
  canExport,
}: AssetsClientProps) {
  const router = useRouter();
  const screens = Grid.useBreakpoint();
  const { message } = App.useApp();

  const searchInputRef = useRef<InputRef>(null);
  const didMountRef = useRef(false);

  const [rows, setRows] = useState(initialRows);
  const [rowCount, setRowCount] = useState(initialTotal);
  const [summary, setSummary] = useState<AssetSummaryCounts>(initialSummary);

  const [page, setPage] = useState(initialQuery.page);
  const [pageSize, setPageSize] = useState(initialQuery.pageSize);
  const [searchInput, setSearchInput] = useState(initialQuery.search);
  const [debouncedSearch, setDebouncedSearch] = useState(initialQuery.search);
  const [orderBy, setOrderBy] = useState(initialQuery.orderBy);
  const [order, setOrder] = useState<SortDirection>(initialQuery.order);

  const [branchId, setBranchId] = useState(initialQuery.branchId);
  const [locationIds, setLocationIds] = useState(initialQuery.locationIds);
  const [categoryId, setCategoryId] = useState(initialQuery.categoryId);
  const [typeId, setTypeId] = useState(initialQuery.typeId);
  const [status, setStatus] = useState<AssetListQueryInput["status"]>(
    initialQuery.status,
  );
  const [condition, setCondition] = useState<AssetListQueryInput["condition"]>(
    initialQuery.condition,
  );
  const [needsAttention, setNeedsAttention] = useState(
    initialQuery.needsAttention,
  );

  const [density, setDensity] = useState<DensityMode>("middle");
  const [moreFilterOpen, setMoreFilterOpen] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [inspectedAssetId, setInspectedAssetId] = useState<string | null>(null);

  const [selectedMap, setSelectedMap] = useState<Record<string, AssetRow>>({});
  const [assetToArchive, setAssetToArchive] = useState<AssetRow | null>(null);
  const [batchArchiveOpen, setBatchArchiveOpen] = useState(false);
  const [importing, setImporting] = useState<ImportRow[] | null>();
  const [exporting, setExporting] = useState(false);

  const [qrDialogOpen, setQrDialogOpen] = useState(false);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrLabels, setQrLabels] = useState<BatchAssetQrLabel[]>([]);
  const [qrMissingCount, setQrMissingCount] = useState(0);
  const [qrGeneratedCount, setQrGeneratedCount] = useState(0);

  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const selectedIds = useMemo(() => Object.keys(selectedMap), [selectedMap]);
  const selectedRows = useMemo(
    () => Object.values(selectedMap),
    [selectedMap],
  );

  const locationOptions = useMemo(() => [
    { value: NO_LOCATION, label: "Belum memiliki lokasi" },
    ...options.locations.filter((item) => !branchId || item.branchId === branchId),
  ], [branchId, options.locations]);

  function changeBranch(value?: string) {
    setBranchId(value ?? "");
    if (value) {
      setLocationIds((ids) => ids.filter((id) =>
        id === NO_LOCATION || options.locations.some(
          (item) => item.value === id && item.branchId === value,
        ),
      ));
    }
    setPage(0);
  }

  function locationSelect(mobile = false) {
    return (
      <Select
        id={mobile ? "m-location" : undefined}
        aria-label="Lokasi"
        placeholder={mobile ? "Semua lokasi" : "Lokasi"}
        style={{ width: mobile ? "100%" : 180 }}
        mode="multiple"
        maxTagCount="responsive"
        allowClear
        showSearch={{ optionFilterProp: "label" }}
        options={locationOptions}
        value={locationIds}
        onChange={(ids) => {
          setLocationIds(ids);
          setPage(0);
        }}
      />
    );
  }

  const filteredTypeOptions = useMemo(() => {
    if (!categoryId) return options.types;
    return options.types.filter((option) => option.categoryId === categoryId);
  }, [categoryId, options.types]);

  const branchLabelById = useMemo(
    () => new Map(options.branches.map((item) => [item.value, item.label])),
    [options.branches],
  );
  const categoryLabelById = useMemo(
    () => new Map(options.categories.map((item) => [item.value, item.label])),
    [options.categories],
  );
  const typeLabelById = useMemo(
    () => new Map(options.types.map((item) => [item.value, item.label])),
    [options.types],
  );

  // Restore saved table density cleanly after hydration
  useEffect(() => {
    void Promise.resolve().then(() => {
      try {
        const stored = window.localStorage.getItem(DENSITY_STORAGE_KEY);
        if (stored === "small" || stored === "middle") {
          setDensity(stored);
        }
      } catch {
        // Ignore storage errors
      }
    });
  }, []);

  // Keyboard shortcut `/` focuses search input
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isEditableElement(event.target)
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Debounce search input to avoid firing Server Action on every keystroke
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput !== debouncedSearch) {
        setDebouncedSearch(searchInput);
        setPage(0);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  const currentQuery = useMemo<AssetsClientProps["initialQuery"]>(
    () => ({
      page,
      pageSize,
      search: debouncedSearch,
      orderBy,
      order,
      branchId,
      locationIds,
      categoryId,
      typeId,
      status,
      condition,
      needsAttention,
    }),
    [
      branchId,
      locationIds,
      categoryId,
      condition,
      debouncedSearch,
      needsAttention,
      order,
      orderBy,
      page,
      pageSize,
      status,
      typeId,
    ],
  );

  const fetchListAndOptionalSummary = useCallback(
    (includeSummary: boolean) => {
      startTransition(async () => {
        try {
          setError("");
          const [result, nextSummary] = await Promise.all([
            getAssets(currentQuery),
            includeSummary ? getAssetSummary() : Promise.resolve(null),
          ]);
          setRows(result.rows);
          setRowCount(result.total);
          if (nextSummary) {
            setSummary(nextSummary);
          }
        } catch {
          setError("Gagal memuat data aset.");
        }
      });
    },
    [currentQuery],
  );

  // Skip initial redundant fetch because SSR already provided initialRows
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }

    window.history.replaceState(null, "", buildQueryString(currentQuery));
    fetchListAndOptionalSummary(false);
  }, [currentQuery, fetchListAndOptionalSummary]);

  function handleDensityChange(value: DensityMode) {
    setDensity(value);
    try {
      window.localStorage.setItem(DENSITY_STORAGE_KEY, value);
    } catch {
      // Ignore storage errors
    }
  }

  function handleSortChange(field: string) {
    if (orderBy === field) {
      setOrder((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setOrderBy(field);
      setOrder("asc");
    }
    setPage(0);
  }

  function handleKpiClick(kind: "all" | "inUse" | "available" | "maintenance" | "attention") {
    if (kind === "all") {
      setStatus("");
      setCondition("");
      setNeedsAttention(false);
    } else if (kind === "attention") {
      const next = !needsAttention;
      setNeedsAttention(next);
      if (next) {
        setStatus("");
        setCondition("");
      }
    } else {
      const targetStatus =
        kind === "inUse"
          ? "IN_USE"
          : kind === "available"
            ? "AVAILABLE"
            : "UNDER_MAINTENANCE";
      setNeedsAttention(false);
      setStatus((current) => (current === targetStatus ? "" : targetStatus));
    }
    setPage(0);
  }

  function resetAllFilters() {
    setSearchInput("");
    setDebouncedSearch("");
    setBranchId("");
    setLocationIds([]);
    setCategoryId("");
    setTypeId("");
    setStatus("");
    setCondition("");
    setNeedsAttention(false);
    setPage(0);
    setMoreFilterOpen(false);
    setMobileFilterOpen(false);
  }

  function toggleRowSelection(row: AssetRow, checked: boolean) {
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (checked) {
        next[row.id] = row;
      } else {
        delete next[row.id];
      }
      return next;
    });
  }

  function toggleSelectAllCurrentPage(checked: boolean) {
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (checked) {
        for (const row of rows) {
          next[row.id] = row;
        }
      } else {
        for (const row of rows) {
          delete next[row.id];
        }
      }
      return next;
    });
  }

  function clearSelection() {
    setSelectedMap({});
  }

  function handleArchiveSingle() {
    if (!assetToArchive) return;

    startTransition(async () => {
      const result = await archiveAsset(assetToArchive.id);
      if (!result.success) {
        message.error(result.message);
        return;
      }
      message.success(result.message);
      setAssetToArchive(null);
      setSelectedMap((prev) => {
        if (!(assetToArchive.id in prev)) return prev;
        const next = { ...prev };
        delete next[assetToArchive.id];
        return next;
      });
      fetchListAndOptionalSummary(true);
    });
  }

  function handleArchiveBatch() {
    if (selectedIds.length === 0) return;

    startTransition(async () => {
      const result = await archiveAssetsBatch(selectedIds);
      if (!result.success) {
        message.error(result.message);
        return;
      }
      const extra =
        result.data && result.data.skippedCount > 0
          ? ` (${result.data.skippedCount} sudah arsip)`
          : "";
      message.success(`${result.message}${extra}`);
      setBatchArchiveOpen(false);
      clearSelection();
      fetchListAndOptionalSummary(true);
    });
  }

  async function handleBatchPrintQr(filtered = false) {
    setQrDialogOpen(true);
    setQrLoading(true);
    setQrLabels([]);
    setQrMissingCount(0);
    setQrGeneratedCount(0);

    try {
      let ids = selectedIds;
      if (filtered) {
        const { rows, total } = await getAssets({ ...currentQuery, page: 0, pageSize: 100 });
        if (!total || total > 100) {
          message.info(total ? "Persempit filter hingga maksimal 100 aset." : "Tidak ada aset untuk dicetak.");
          setQrDialogOpen(false);
          return;
        }
        ids = rows.map((row) => row.id);
      }
      const result = await getBatchAssetQrLabels(ids);
      if (!result.success || !result.data) {
        message.error(result.message || "Gagal menyiapkan label QR");
        setQrDialogOpen(false);
        return;
      }
      setQrLabels(result.data.labels);
      setQrMissingCount(result.data.missingCount);
      setQrGeneratedCount(result.data.generatedCount);
    } catch {
      message.error("Gagal menyiapkan label QR");
      setQrDialogOpen(false);
    } finally {
      setQrLoading(false);
    }
  }

  async function handleSelection(edit: boolean) {
    if (selectedIds.length > limit)
      return message.error("Pilih maksimal 1.000 aset.");
    setExporting(true);
    try {
      const source = { ids: selectedIds };
      if (!edit) return await exportTemplate(source);
      const data = await templateRows(source, true);
      if (!data.rows) return message.error(data.error);
      setImporting(data.rows);
    } catch {
      message.error("Gagal menyiapkan aset terpilih.");
    } finally {
      setExporting(false);
    }
  }
  async function handleExportExcel(source: "selected" | "filtered") {
    if (!canExport) return;
    setExporting(true);
    try {
      let targetRows = selectedRows;
      let filename = "Aset-terpilih";

      if (source === "filtered") {
        const result = await getAssets({
          ...currentQuery,
          page: 0,
          pageSize: 100,
        });
        targetRows = result.rows;
        filename = "Daftar-aset";
      }

      if (targetRows.length === 0) {
        message.info("Tidak ada data aset untuk diekspor");
        return;
      }

      await logExport("Excel", targetRows.length);
      await downloadExcel(filename, EXPORT_HEADERS, toExportRows(targetRows));
      message.success(`${targetRows.length} aset diekspor ke Excel`);
    } catch {
      message.error("Gagal mengekspor data aset");
    } finally {
      setExporting(false);
    }
  }

  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];
    if (needsAttention) {
      chips.push({
        key: "needsAttention",
        label: "Butuh perhatian",
        onRemove: () => {
          setNeedsAttention(false);
          setPage(0);
        },
      });
    }
    if (branchId) {
      chips.push({
        key: "branch",
        label: `Cabang: ${branchLabelById.get(branchId) ?? branchId}`,
        onRemove: () => {
          setBranchId("");
          setPage(0);
        },
      });
    }
    for (const id of locationIds) {
      const label = locationOptions.find((item) => item.value === id)?.label;
      chips.push({
        key: `location-${id}`,
        label: `Lokasi: ${label ?? id}`,
        onRemove: () => {
          setLocationIds((ids) => ids.filter((value) => value !== id));
          setPage(0);
        },
      });
    }
    if (categoryId) {
      chips.push({
        key: "category",
        label: `Kategori: ${categoryLabelById.get(categoryId) ?? categoryId}`,
        onRemove: () => {
          setCategoryId("");
          setTypeId("");
          setPage(0);
        },
      });
    }
    if (typeId) {
      chips.push({
        key: "type",
        label: `Tipe: ${typeLabelById.get(typeId) ?? typeId}`,
        onRemove: () => {
          setTypeId("");
          setPage(0);
        },
      });
    }
    if (status) {
      chips.push({
        key: "status",
        label: `Status: ${formatAssetStatus(status)}`,
        onRemove: () => {
          setStatus("");
          setPage(0);
        },
      });
    }
    if (condition) {
      chips.push({
        key: "condition",
        label: `Kondisi: ${formatAssetCondition(condition)}`,
        onRemove: () => {
          setCondition("");
          setPage(0);
        },
      });
    }
    return chips;
  }, [
    branchId,
    branchLabelById,
    locationIds,
    locationOptions,
    categoryId,
    categoryLabelById,
    condition,
    needsAttention,
    status,
    typeId,
    typeLabelById,
  ]);

  const secondaryFilterCount = (typeId ? 1 : 0) + (status ? 1 : 0);
  const allCurrentPageSelected =
    rows.length > 0 && rows.every((row) => row.id in selectedMap);
  const someCurrentPageSelected =
    rows.some((row) => row.id in selectedMap) && !allCurrentPageSelected;

  const kpiCards = [
    {
      key: "all" as const,
      label: "Semua aset",
      value: summary.total,
      hint: "Total terdata",
      accent: "#304b8e",
      active: !status && !condition && !needsAttention,
    },
    {
      key: "inUse" as const,
      label: "Dipakai",
      value: summary.inUse,
      hint: "Aktif operasional",
      accent: "#4688bd",
      active: !needsAttention && status === "IN_USE",
    },
    {
      key: "available" as const,
      label: "Tersedia",
      value: summary.available,
      hint: "Siap digunakan",
      accent: "#14714f",
      active: !needsAttention && status === "AVAILABLE",
    },
    {
      key: "maintenance" as const,
      label: "Dalam perawatan",
      value: summary.underMaintenance,
      hint: "Servis terjadwal",
      accent: "#905309",
      active: !needsAttention && status === "UNDER_MAINTENANCE",
    },
    {
      key: "attention" as const,
      label: "Butuh perhatian",
      value: summary.needsAttention,
      hint: "Rusak & perlu perbaikan",
      accent: "#b52f36",
      active: needsAttention,
    },
  ];

  const renderSortIcon = ({
    sortOrder,
  }: {
    sortOrder: "ascend" | "descend" | null;
  }) =>
    sortOrder === "ascend" ? (
      <CaretUpIcon size={12} aria-hidden="true" />
    ) : sortOrder === "descend" ? (
      <CaretDownIcon size={12} aria-hidden="true" />
    ) : (
      <ArrowsDownUpIcon size={12} aria-hidden="true" />
    );

  const columns = useMemo<NonNullable<TableProps<AssetRow>["columns"]>>(
    () => [
      {
        key: "assetCode",
        title: "Aset",
        width: 280,
        sorter: true,
        sortOrder:
          orderBy !== "assetCode"
            ? null
            : order === "desc"
              ? "descend"
              : "ascend",
        sortIcon: renderSortIcon,
        render: (_, row) => {
          const brandModel = [row.brand, row.model].filter(Boolean).join(" ");
          const metaParts = [
            formatNumber(row.quantity) + " unit",
            brandModel || null,
            row.serialNumber ? `SN ${row.serialNumber}` : null,
          ].filter(Boolean);
          return (
            <div className={styles.assetCell}>
              <Link
                href={`/assets/${row.id}`}
                className={styles.assetCodeLink}
                onClick={(event) => event.stopPropagation()}
              >
                {row.assetCode}
              </Link>
              <span className={styles.assetName}>{row.name}</span>
              {metaParts.length > 0 && (
                <span className={styles.assetMeta}>
                  {metaParts.join(" · ")}
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: "classification",
        title: "Klasifikasi",
        width: 155,
        render: (_, row) => (
          <div className={styles.classCell}>
            <span className={styles.classPrimary}>{row.categoryName}</span>
            <span className={styles.classSub}>
              {row.categoryCode} / {row.typeName}
            </span>
          </div>
        ),
      },
      {
        key: "location",
        title: "Lokasi & cabang",
        width: 210,
        render: (_, row) => (
          <div className={styles.locationCell}>
            <div className={styles.locationTop}>
              <span className={styles.branchBadge}>{row.currentBranchCode}</span>
              <span className={styles.locationName}>
                {row.currentLocationName || row.currentBranchName}
              </span>
            </div>
            <span className={styles.classSub}>
              {row.currentDepartmentName || "Departemen belum diatur"}
            </span>
          </div>
        ),
      },
      {
        key: "pic",
        title: "PIC",
        width: 170,
        render: (_, row) =>
          row.currentPicName ? (
            <div className={styles.picWrap}>
              <span className={styles.picAvatar} aria-hidden="true">
                {getInitials(row.currentPicName)}
              </span>
              <span className={styles.picName}>{row.currentPicName}</span>
            </div>
          ) : (
            <span className="muted" style={{ fontSize: 12.5 }}>
              Belum ditetapkan
            </span>
          ),
      },
      {
        key: "status",
        title: "Status & kondisi",
        width: 170,
        sorter: true,
        sortOrder:
          orderBy !== "status"
            ? null
            : order === "desc"
              ? "descend"
              : "ascend",
        sortIcon: renderSortIcon,
        render: (_, row) => (
          <div className={styles.statusStack}>
            <AssetStatusChip status={row.status} />
            <span className={styles.conditionLine}>
              <span
                className={styles.conditionDot}
                style={{ background: CONDITION_DOT_COLORS[row.condition] }}
                aria-hidden="true"
              />
              {formatAssetCondition(row.condition)}
            </span>
          </div>
        ),
      },
      {
        key: "actions",
        title: "Aksi",
        width: 120,
        align: "right",
        render: (_, row) => {
          const menuItems: MenuProps["items"] = [
            {
              key: "detail",
              label: "Lihat halaman detail",
              icon: <EyeIcon size={16} aria-hidden="true" />,
              onClick: () => router.push(`/assets/${row.id}`),
            },
          ];

          if (canManage) {
            menuItems.push(
              {
                key: "edit",
                label: "Edit aset",
                icon: <PencilSimpleIcon size={16} aria-hidden="true" />,
                onClick: () => router.push(`/assets/${row.id}/edit`),
              },
              { type: "divider" },
              {
                key: "archive",
                label: "Arsipkan aset",
                danger: true,
                disabled: row.status === "ARCHIVED",
                icon: <ArchiveIcon size={16} aria-hidden="true" />,
                onClick: () => setAssetToArchive(row),
              },
            );
          }

          return (
            <div
              className={styles.rowActions}
              onClick={(event) => event.stopPropagation()}
            >
              <Tooltip title="Inspeksi cepat">
                <Button
                  type="text"
                  aria-label={`Inspeksi cepat ${row.assetCode}`}
                  icon={<EyeIcon size={17} aria-hidden="true" />}
                  onClick={() => setInspectedAssetId(row.id)}
                />
              </Tooltip>
              {canManage && (
                <Tooltip title="Edit aset">
                  <Button
                    type="text"
                    aria-label={`Edit ${row.assetCode}`}
                    icon={<PencilSimpleIcon size={17} aria-hidden="true" />}
                    onClick={() => router.push(`/assets/${row.id}/edit`)}
                  />
                </Tooltip>
              )}
              <Dropdown trigger={["click"]} menu={{ items: menuItems }}>
                <Button
                  type="text"
                  aria-label={`Aksi lainnya ${row.assetCode}`}
                  icon={
                    <DotsThreeVerticalIcon
                      size={18}
                      weight="bold"
                      aria-hidden="true"
                    />
                  }
                />
              </Dropdown>
            </div>
          );
        },
      },
    ],
    [canManage, order, orderBy, router],
  );

  const secondaryFilterContent = (
    <div className={styles.popoverBody}>
      <div className="field">
        <label htmlFor="popover-type">Tipe aset</label>
        <Select
          id="popover-type"
          placeholder="Semua tipe"
          allowClear
          showSearch={{ optionFilterProp: "label" }}
          options={filteredTypeOptions}
          value={typeId || undefined}
          onChange={(value) => {
            setTypeId(value ?? "");
            setPage(0);
          }}
        />
      </div>
      <div className="field">
        <label htmlFor="popover-status">Status aset</label>
        <Select
          id="popover-status"
          placeholder="Semua status"
          allowClear
          showSearch={{ optionFilterProp: "label" }}
          options={assetStatusOptions}
          value={status || undefined}
          onChange={(value) => {
            setNeedsAttention(false);
            setStatus(value ?? "");
            setPage(0);
          }}
        />
      </div>
      <div className={styles.popoverFooter}>
        <Button type="link" size="small" onClick={resetAllFilters}>
          Reset semua
        </Button>
        <Button size="small" onClick={() => setMoreFilterOpen(false)}>
          Selesai
        </Button>
      </div>
    </div>
  );

  return (
    <div className={styles.root}>
      {/* Unified Header — single primary CTA for /assets (AppShell hides topbar copy here) */}
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.titleRow}>
            <h1>Daftar aset</h1>
            <span className={styles.countPill}>
              {formatNumber(summary.total)} unit
            </span>
          </div>
          <p className={styles.subtitle}>
            Telusuri lokasi, penanggung jawab, dan kondisi setiap aset
          </p>
        </div>

        <div className={styles.headerActions}>
          {(hasPermission(role, "assets_import") ||
            hasPermission(role, "assets_update_excel")) && (
            <Button onClick={() => setImporting(null)}>Impor aset</Button>
          )}
          {canExport && (
            <Button
              icon={<DownloadSimpleIcon size={16} aria-hidden="true" />}
              loading={exporting}
              onClick={() => void handleExportExcel("filtered")}
            >
              Export Excel
            </Button>
          )}
          {canManage && (
            <Button
              type="primary"
              icon={<PlusIcon size={16} weight="bold" aria-hidden="true" />}
              onClick={() => router.push("/assets/create")}
            >
              Tambah aset
            </Button>
          )}
        </div>
      </header>

      {/* Interactive KPI / Status Quick-Filter Cards */}
      <section aria-label="Ringkasan status aset" className={styles.kpiGrid}>
        {kpiCards.map((card) => (
          <button
            key={card.key}
            type="button"
            aria-pressed={card.active}
            style={{ "--kpi-accent": card.accent } as React.CSSProperties}
            className={`${styles.kpiCard} ${
              card.active ? styles.kpiCardActive : ""
            }`}
            onClick={() => handleKpiClick(card.key)}
          >
            <div className={styles.kpiTop}>
              <span className={styles.kpiLabel}>{card.label}</span>
              {card.active && (
                <span className={styles.kpiActiveTag}>Aktif</span>
              )}
            </div>
            <span className={styles.kpiValue}>{formatNumber(card.value)}</span>
            <span className={styles.kpiHint}>{card.hint}</span>
          </button>
        ))}
      </section>

      {/* Main Operational Ledger Panel */}
      <section className={styles.ledgerPanel}>
        {/* Compact Toolbar */}
        <div className={styles.toolbar}>
          <div className={styles.toolbarRow}>
            <div className={styles.searchWrap}>
              <Input
                ref={searchInputRef}
                allowClear
                aria-label="Cari aset"
                prefix={
                  <MagnifyingGlassIcon size={16} aria-hidden="true" />
                }
                suffix={
                  <span className={styles.keycap} aria-hidden="true">
                    /
                  </span>
                }
                placeholder="Cari kode, nama, SN, lokasi, atau PIC"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
            </div>

            {/* Core Desktop Inline Filters */}
            <div className={styles.desktopFilters}>
              <Select
                aria-label="Cabang"
                placeholder="Cabang"
                allowClear
                className={styles.filterSelect}
                showSearch={{ optionFilterProp: "label" }}
                options={options.branches}
                value={branchId || undefined}
                onChange={changeBranch}
              />
              {locationSelect()}
              <Select
                aria-label="Kategori"
                placeholder="Kategori"
                allowClear
                className={styles.filterSelect}
                showSearch={{ optionFilterProp: "label" }}
                options={options.categories}
                value={categoryId || undefined}
                onChange={(value) => {
                  setCategoryId(value ?? "");
                  setTypeId("");
                  setPage(0);
                }}
              />
              <Select
                aria-label="Kondisi"
                placeholder="Kondisi"
                allowClear
                className={styles.filterSelect}
                showSearch={{ optionFilterProp: "label" }}
                options={assetConditionOptions}
                value={condition || undefined}
                onChange={(value) => {
                  setCondition(value ?? "");
                  setPage(0);
                }}
              />
              <Popover
                trigger="click"
                placement="bottomRight"
                open={moreFilterOpen}
                onOpenChange={setMoreFilterOpen}
                content={secondaryFilterContent}
              >
                <Badge count={secondaryFilterCount} size="small" color="#304b8e">
                  <Button
                    icon={
                      <SlidersHorizontalIcon size={16} aria-hidden="true" />
                    }
                  >
                    Filter lainnya
                  </Button>
                </Badge>
              </Popover>
            </div>

            <div className={styles.toolbarRight}>
              {/* Mobile Filter Drawer Trigger */}
              <span className={styles.mobileFilterWrap}>
                <Button
                  icon={<FunnelIcon size={16} aria-hidden="true" />}
                  onClick={() => setMobileFilterOpen(true)}
                >
                  Filter
                  {activeChips.length > 0 ? ` (${activeChips.length})` : ""}
                </Button>
              </span>

              {/* Density Toggle (desktop only) */}
              {screens.md !== false && (
                <Segmented<DensityMode>
                  aria-label="Kepadatan tabel"
                  value={density}
                  onChange={handleDensityChange}
                  options={[
                    {
                      value: "small",
                      label: "Ringkas",
                      icon: <RowsIcon size={14} aria-hidden="true" />,
                    },
                    {
                      value: "middle",
                      label: "Normal",
                    },
                  ]}
                />
              )}
            </div>
          </div>

          {/* Active Filter Chips Row */}
          {activeChips.length > 0 && (
            <div className={styles.chipsRow}>
              <span className={styles.chipsLabel}>Filter aktif:</span>
              {activeChips.map((chip) => (
                <Tag
                  key={chip.key}
                  closable
                  className={styles.filterChip}
                  onClose={(event) => {
                    event.preventDefault();
                    chip.onRemove();
                  }}
                >
                  {chip.label}
                </Tag>
              ))}
              {locationIds.length > 0 && (
                <Button size="small" loading={qrLoading} onClick={() => void handleBatchPrintQr(true)}>
                  Cetak QR hasil filter
                </Button>
              )}
              <Button type="link" size="small" onClick={resetAllFilters}>
                Hapus semua
              </Button>
            </div>
          )}
        </div>

        {/* Batch Action Bar */}
        {selectedIds.length > 0 && (
          <div className={styles.batchBar} role="region" aria-label="Aksi massal">
            <div className={styles.batchSummary}>
              <span className={styles.batchCount}>
                {formatNumber(selectedIds.length)}
              </span>
              <span>aset dipilih</span>
            </div>
            <div className={styles.batchActions}>
              {hasPermission(role, "assets_update_table") && (
                <button
                  type="button"
                  className={styles.batchBtn}
                  disabled={exporting}
                  onClick={() => void handleSelection(true)}
                >
                  Update massal
                </button>
              )}
              {hasPermission(role, "assets_export_template") && (
                <button
                  type="button"
                  className={styles.batchBtn}
                  disabled={exporting}
                  onClick={() => void handleSelection(false)}
                >
                  Templat terpilih
                </button>
              )}
              <button
                type="button"
                className={styles.batchBtn}
                onClick={() => void handleBatchPrintQr()}
              >
                <QrCodeIcon size={15} aria-hidden="true" />
                <span>Cetak Label QR</span>
              </button>
              {canExport && (
                <button
                  type="button"
                  className={styles.batchBtn}
                  disabled={exporting}
                  onClick={() => void handleExportExcel("selected")}
                >
                  <DownloadSimpleIcon size={15} aria-hidden="true" />
                  <span>Export terpilih</span>
                </button>
              )}
              {canManage && (
                <button
                  type="button"
                  className={`${styles.batchBtn} ${styles.batchBtnDanger}`}
                  disabled={isPending}
                  onClick={() => setBatchArchiveOpen(true)}
                >
                  <ArchiveIcon size={15} aria-hidden="true" />
                  <span>Arsipkan</span>
                </button>
              )}
              <button
                type="button"
                className={styles.batchCancel}
                onClick={clearSelection}
              >
                Batal
              </button>
            </div>
          </div>
        )}

        {/* Error Banner */}
        {error ? (
          <div style={{ padding: 16 }}>
            <Alert
              type="error"
              title={error}
              showIcon
              action={
                <Button
                  size="small"
                  onClick={() => fetchListAndOptionalSummary(false)}
                >
                  Coba lagi
                </Button>
              }
            />
          </div>
        ) : (
          <>
            {/* Desktop Composed 6-Column Table */}
            <div className={styles.desktopTable}>
              <Table<AssetRow>
                rowKey="id"
                size={density}
                loading={isPending}
                pagination={false}
                dataSource={rows}
                columns={columns}
                scroll={{ x: 980 }}
                rowClassName={(row) =>
                  row.id === inspectedAssetId ? styles.inspectedRow : ""
                }
                rowSelection={{
                  selectedRowKeys: selectedIds,
                  preserveSelectedRowKeys: true,
                  onSelect: (record, selected) =>
                    toggleRowSelection(record, selected),
                  onSelectAll: (selected) =>
                    toggleSelectAllCurrentPage(selected),
                }}
                onRow={(record) => ({
                  onClick: () => setInspectedAssetId(record.id),
                })}
                onChange={(_, __, sorter) => {
                  if (!Array.isArray(sorter) && sorter.columnKey) {
                    handleSortChange(String(sorter.columnKey));
                  }
                }}
                locale={{
                  emptyText: (
                    <Empty
                      image={Empty.PRESENTED_IMAGE_SIMPLE}
                      description="Tidak ada aset yang cocok dengan filter saat ini"
                    >
                      {(activeChips.length > 0 || debouncedSearch) && (
                        <Button onClick={resetAllFilters}>Reset filter</Button>
                      )}
                    </Empty>
                  ),
                }}
              />
            </div>

            {/* Mobile Friendly Card List */}
            <div className={styles.mobileList}>
              <div className={styles.mobileControls}>
                <Checkbox
                  checked={allCurrentPageSelected}
                  indeterminate={someCurrentPageSelected}
                  onChange={(event) =>
                    toggleSelectAllCurrentPage(event.target.checked)
                  }
                >
                  Pilih halaman ini
                </Checkbox>
                <Select
                  aria-label="Urutkan aset"
                  size="small"
                  className={styles.mobileSortSelect}
                  value={`${orderBy}:${order}`}
                  options={MOBILE_SORT_OPTIONS}
                  onChange={(value) => {
                    const [field, dir] = value.split(":");
                    setOrderBy(field);
                    setOrder(dir === "asc" ? "asc" : "desc");
                    setPage(0);
                  }}
                />
              </div>

              {rows.length === 0 ? (
                <div className="panel" style={{ padding: 24 }}>
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="Tidak ada aset yang cocok dengan filter"
                  >
                    {(activeChips.length > 0 || debouncedSearch) && (
                      <Button onClick={resetAllFilters}>Reset filter</Button>
                    )}
                  </Empty>
                </div>
              ) : (
                rows.map((row) => {
                  const checked = row.id in selectedMap;
                  return (
                    <article
                      key={row.id}
                      className={`${styles.mobileCard} ${
                        checked ? styles.mobileCardSelected : ""
                      }`}
                    >
                      <div className={styles.mobileCardTop}>
                        <div className={styles.mobileCheckWrap}>
                          <Checkbox
                            checked={checked}
                            aria-label={`Pilih ${row.assetCode}`}
                            onChange={(event) =>
                              toggleRowSelection(row, event.target.checked)
                            }
                          />
                        </div>
                        <div
                          className={styles.mobileCardTitle}
                          onClick={() => setInspectedAssetId(row.id)}
                        >
                          <span className={styles.assetCodeLink}>
                            {row.assetCode}
                          </span>
                          <span className={styles.assetName}>{row.name}</span>
                        </div>
                        <div className={styles.mobileCardStatus}>
                          <AssetStatusChip status={row.status} />
                        </div>
                      </div>

                      <div
                        className={styles.mobileCardMeta}
                        onClick={() => setInspectedAssetId(row.id)}
                      >
                        <div className={styles.mobileMetaItem}>
                          <MapPinIcon size={14} aria-hidden="true" />
                          <span>
                            {row.currentBranchCode} ·{" "}
                            {row.currentLocationName || row.currentBranchName}
                          </span>
                        </div>
                        <div className={styles.mobileMetaItem}>
                          <UserIcon size={14} aria-hidden="true" />
                          <span>{row.currentPicName || "Belum ditetapkan"}</span>
                        </div>
                      </div>

                      <div className={styles.mobileCardFooter}>
                        <AssetConditionChip condition={row.condition} />
                        <div className={styles.mobileCardBtns}>
                          <Button
                            size="small"
                            onClick={() => setInspectedAssetId(row.id)}
                          >
                            Inspeksi
                          </Button>
                          <Button
                            size="small"
                            type="primary"
                            ghost
                            onClick={() => router.push(`/assets/${row.id}`)}
                          >
                            Detail
                          </Button>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>

            {/* Unified Pagination Bar */}
            <div className={styles.paginationBar}>
              <Pagination
                current={page + 1}
                total={rowCount}
                pageSize={pageSize}
                showSizeChanger
                pageSizeOptions={[10, 25, 50, 100]}
                simple={screens.xs}
                showLessItems
                responsive
                showTotal={(total, [start, end]) =>
                  `${start}–${end} dari ${formatNumber(total)} aset`
                }
                onChange={(nextPage, nextSize) => {
                  if (nextSize !== pageSize) {
                    setPageSize(nextSize);
                    setPage(0);
                  } else {
                    setPage(nextPage - 1);
                  }
                }}
              />
            </div>
          </>
        )}
      </section>

      {/* Mobile Filter Drawer */}
      <Drawer
        open={mobileFilterOpen}
        placement="bottom"
        size="auto"
        title="Filter aset"
        onClose={() => setMobileFilterOpen(false)}
        footer={
          <div className={styles.mobileFilterFooter}>
            <Button style={{ flex: 1 }} onClick={resetAllFilters}>
              Reset
            </Button>
            <Button
              type="primary"
              style={{ flex: 1 }}
              onClick={() => setMobileFilterOpen(false)}
            >
              Terapkan
            </Button>
          </div>
        }
      >
        <div className={styles.mobileFilterStack}>
          <div className="field">
            <label htmlFor="m-branch">Cabang</label>
            <Select
              id="m-branch"
              placeholder="Semua cabang"
              allowClear
              showSearch={{ optionFilterProp: "label" }}
              options={options.branches}
              value={branchId || undefined}
              onChange={changeBranch}
            />
          </div>
          <div className="field">
            <label htmlFor="m-location">Lokasi</label>
            {locationSelect(true)}
          </div>
          <div className="field">
            <label htmlFor="m-category">Kategori</label>
            <Select
              id="m-category"
              placeholder="Semua kategori"
              allowClear
              showSearch={{ optionFilterProp: "label" }}
              options={options.categories}
              value={categoryId || undefined}
              onChange={(value) => {
                setCategoryId(value ?? "");
                setTypeId("");
                setPage(0);
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="m-type">Tipe</label>
            <Select
              id="m-type"
              placeholder="Semua tipe"
              allowClear
              showSearch={{ optionFilterProp: "label" }}
              options={filteredTypeOptions}
              value={typeId || undefined}
              onChange={(value) => {
                setTypeId(value ?? "");
                setPage(0);
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="m-status">Status</label>
            <Select
              id="m-status"
              placeholder="Semua status"
              allowClear
              showSearch={{ optionFilterProp: "label" }}
              options={assetStatusOptions}
              value={status || undefined}
              onChange={(value) => {
                setNeedsAttention(false);
                setStatus(value ?? "");
                setPage(0);
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="m-condition">Kondisi</label>
            <Select
              id="m-condition"
              placeholder="Semua kondisi"
              allowClear
              showSearch={{ optionFilterProp: "label" }}
              options={assetConditionOptions}
              value={condition || undefined}
              onChange={(value) => {
                setCondition(value ?? "");
                setPage(0);
              }}
            />
          </div>
        </div>
      </Drawer>

      {/* Slide-over Quick-Inspect Drawer */}
      <AssetQuickInspectDrawer
        assetId={inspectedAssetId}
        canManage={canManage}
        onClose={() => setInspectedAssetId(null)}
      />

      {importing !== undefined && (
        <ImportDialog
          role={role}
          initial={importing ?? undefined}
          filtered={{ filter: currentQuery }}
          close={(saved) => {
            setImporting(undefined);
            if (saved) {
              clearSelection();
              fetchListAndOptionalSummary(true);
            }
          }}
        />
      )}
      {/* Batch QR Label Print Dialog */}
      <BatchQrPrintDialog
        open={qrDialogOpen}
        loading={qrLoading}
        labels={qrLabels}
        missingCount={qrMissingCount}
        generatedCount={qrGeneratedCount}
        onClose={() => setQrDialogOpen(false)}
      />

      {/* Single Archive Confirm */}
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
        onConfirm={handleArchiveSingle}
      />

      {/* Batch Archive Confirm */}
      <ConfirmDialog
        open={batchArchiveOpen}
        title={`Arsipkan ${selectedIds.length} aset?`}
        description={`Sebanyak ${selectedIds.length} aset terpilih akan diubah statusnya menjadi Diarsipkan. Aset yang sudah diarsipkan akan dilewati.`}
        confirmText="Arsipkan semua"
        loading={isPending}
        onClose={() => setBatchArchiveOpen(false)}
        onConfirm={handleArchiveBatch}
      />
    </div>
  );
}
