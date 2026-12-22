"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { App, Button, DatePicker, Input, InputNumber, Select, Spin } from "antd";
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/csr/CalendarBlank";
import { CaretRightIcon } from "@phosphor-icons/react/dist/csr/CaretRight";
import { CheckCircleIcon } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { CircleIcon } from "@phosphor-icons/react/dist/csr/Circle";
import { FloppyDiskIcon } from "@phosphor-icons/react/dist/csr/FloppyDisk";
import { IdentificationCardIcon } from "@phosphor-icons/react/dist/csr/IdentificationCard";
import { InfoIcon } from "@phosphor-icons/react/dist/csr/Info";
import { MapPinIcon } from "@phosphor-icons/react/dist/csr/MapPin";
import { PackageIcon } from "@phosphor-icons/react/dist/csr/Package";
import { ReceiptIcon } from "@phosphor-icons/react/dist/csr/Receipt";
import { TagIcon } from "@phosphor-icons/react/dist/csr/Tag";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/csr/WarningCircle";
import dayjs from "dayjs";
import {
  Controller,
  useForm,
  useWatch,
  type Resolver,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Field } from "@/components/form/Field";
import {
  createAsset,
  generateAssetCodePreview,
  updateAsset,
} from "@/features/assets/actions";
import {
  AssetConditionChip,
  AssetStatusChip,
} from "@/features/assets/components/AssetChips";
import {
  CreatableMasterSelect,
  type CreatableMasterSelectResult,
} from "@/features/assets/components/CreatableMasterSelect";
import type {
  AssetFormOptions,
  AssetSelectOption,
} from "@/features/assets/options/actions";
import {
  assetConditionOptions,
  assetDefaults,
  assetFormSchema,
  assetStatusOptions,
  type AssetFormInput,
} from "@/features/assets/schemas";
import { createAssetCategory } from "@/features/master-data/asset-categories/actions";
import { createAssetType } from "@/features/master-data/asset-types/actions";
import { createBranch } from "@/features/master-data/branches/actions";
import { createDepartment } from "@/features/master-data/departments/actions";
import { createLocation } from "@/features/master-data/locations/actions";
import type { AssetCondition, AssetStatus } from "@/generated/prisma/client";
import type { SelectOption } from "@/types/datagrid";
import { formatAmount, valuation } from "@/features/assets/valuation";
import styles from "./asset-form.module.css";

type AssetFormProps = {
  mode: "create" | "edit";
  assetId?: string;
  updatedAt?: string;
  assetCode?: string;
  defaultValues?: AssetFormInput;
  options: AssetFormOptions;
};

type PreviewParams = {
  requestKey: string;
  currentBranchId: string;
  categoryId: string;
  typeId: string;
};

type PreviewState = {
  requestKey: string;
  status: "success" | "error";
  assetCode: string;
  message: string;
};

const FIELD_LABELS: Record<keyof AssetFormInput, string> = {
  name: "Nama aset",
  brand: "Merek",
  model: "Model",
  serialNumber: "Nomor seri",
  description: "Deskripsi",
  categoryId: "Kategori aset",
  typeId: "Tipe aset",
  status: "Status",
  condition: "Kondisi",
  currentBranchId: "Cabang",
  currentDepartmentId: "Departemen",
  currentLocationId: "Lokasi",
  currentPicEmployeeId: "PIC aset",
  purchaseDate: "Tanggal pembelian",
  supplierName: "Pemasok",
  invoiceNumber: "Nomor faktur",
  purchasePrice: "Harga per unit",
  depreciationRate: "Penyusutan per tahun (%)",
  quantity: "Jumlah unit",
  currency: "Mata uang",
  warrantyStartDate: "Awal garansi",
  warrantyEndDate: "Akhir garansi",
  purchaseNotes: "Catatan pembelian",
};

const REQUIRED_CHECKLIST_FIELDS: {
  name: keyof AssetFormInput;
  label: string;
}[] = [
  { name: "name", label: "Nama aset" },
  { name: "categoryId", label: "Kategori aset" },
  { name: "typeId", label: "Tipe aset" },
  { name: "currentBranchId", label: "Cabang" },
  { name: "status", label: "Status" },
  { name: "condition", label: "Kondisi" },
];

const EMPTY_ADDITIONS: AssetFormOptions = {
  branches: [],
  departments: [],
  locations: [],
  employees: [],
  categories: [],
  types: [],
};

function mergeOptions<T extends SelectOption>(base: T[], added: T[]): T[] {
  if (added.length === 0) return base;
  const byValue = new Map<string, T>();
  for (const item of base) byValue.set(item.value, item);
  for (const item of added) byValue.set(item.value, item);
  return Array.from(byValue.values()).sort((a, b) =>
    a.label.localeCompare(b.label, "id"),
  );
}

function focusFormField(fieldName: string) {
  const el = document.getElementById(fieldName);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  requestAnimationFrame(() => {
    el.focus({ preventScroll: true });
  });
}

function AssetTextField({
  name,
  label,
  control,
  required,
  multiline,
  type,
  placeholder,
  options,
  uppercase,
  maxLength,
  prefix,
  onValueChange,
}: {
  name: keyof AssetFormInput;
  label: string;
  control: ReturnType<typeof useForm<AssetFormInput>>["control"];
  required?: boolean;
  multiline?: boolean;
  type?: "number" | "date";
  placeholder?: string;
  options?: SelectOption[];
  uppercase?: boolean;
  maxLength?: number;
  prefix?: string;
  onValueChange?: (value: string) => void;
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => {
        const value = String(field.value ?? "");
        const errorId = error ? `${name}-error` : undefined;
        return (
          <Field
            id={name}
            label={label}
            required={required}
            error={error?.message}
          >
            {options ? (
              <Select
                {...field}
                id={name}
                allowClear
                showSearch={{ optionFilterProp: "label" }}
                options={options}
                placeholder={placeholder ?? `Pilih ${label.toLowerCase()}`}
                value={value || undefined}
                status={error ? "error" : undefined}
                aria-required={required}
                aria-describedby={errorId}
                onChange={(v) => {
                  field.onChange(v ?? "");
                  onValueChange?.(v ?? "");
                }}
              />
            ) : type === "date" ? (
              <DatePicker
                {...field}
                id={name}
                value={value ? dayjs(value) : null}
                format="DD/MM/YYYY"
                placeholder={placeholder ?? "HH/BB/TTTT"}
                status={error ? "error" : undefined}
                aria-required={required}
                aria-describedby={errorId}
                suffix={<CalendarBlankIcon size={18} />}
                onChange={(date) =>
                  field.onChange(date?.format("YYYY-MM-DD") ?? "")
                }
              />
            ) : type === "number" ? (
              <InputNumber
                {...field}
                id={name}
                stringMode
                min={name === "quantity" ? "1" : "0"}
                prefix={prefix}
                placeholder={placeholder ?? "0"}
                status={error ? "error" : undefined}
                aria-required={required}
                aria-describedby={errorId}
                value={value || null}
                onChange={(v) => field.onChange(v ?? "")}
              />
            ) : multiline ? (
              <Input.TextArea
                {...field}
                id={name}
                rows={3}
                value={value}
                placeholder={placeholder}
                status={error ? "error" : undefined}
                aria-required={required}
                aria-describedby={errorId}
              />
            ) : (
              <Input
                {...field}
                id={name}
                value={value}
                maxLength={maxLength}
                placeholder={placeholder}
                status={error ? "error" : undefined}
                aria-required={required}
                aria-describedby={errorId}
                className={uppercase ? styles.uppercaseInput : undefined}
                onChange={(e) => {
                  const nextVal = uppercase
                    ? e.target.value.toUpperCase()
                    : e.target.value;
                  field.onChange(nextVal);
                  onValueChange?.(nextVal);
                }}
              />
            )}
          </Field>
        );
      }}
    />
  );
}

export function AssetForm({
  mode,
  assetId,
  updatedAt,
  assetCode,
  defaultValues = assetDefaults,
  options,
}: AssetFormProps) {
  const router = useRouter();
  const { message } = App.useApp();

  const [version] = useState(updatedAt);
  const [isPending, startTransition] = useTransition();
  const [previewState, setPreviewState] = useState<PreviewState | null>(null);
  const [addedOptions, setAddedOptions] =
    useState<AssetFormOptions>(EMPTY_ADDITIONS);

  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const submitIntentRef = useRef<"save" | "saveAndNew">("save");

  const form = useForm<AssetFormInput>({
    mode: "onBlur",
    resolver: zodResolver(
      assetFormSchema,
    ) as unknown as Resolver<AssetFormInput>,
    defaultValues,
  });

  const mergedOptions = useMemo<AssetFormOptions>(
    () => ({
      branches: mergeOptions(options.branches, addedOptions.branches),
      departments: mergeOptions(options.departments, addedOptions.departments),
      locations: mergeOptions(options.locations, addedOptions.locations),
      employees: mergeOptions(options.employees, addedOptions.employees),
      categories: mergeOptions(options.categories, addedOptions.categories),
      types: mergeOptions(options.types, addedOptions.types),
    }),
    [options, addedOptions],
  );

  const watchedName = useWatch({ control: form.control, name: "name" }) ?? "";
  const watchedBrand = useWatch({ control: form.control, name: "brand" }) ?? "";
  const watchedModel = useWatch({ control: form.control, name: "model" }) ?? "";
  const watchedStatus =
    (useWatch({ control: form.control, name: "status" }) as AssetStatus) ??
    "AVAILABLE";
  const watchedCondition =
    (useWatch({
      control: form.control,
      name: "condition",
    }) as AssetCondition) ?? "GOOD";
  const watchedBranchId =
    useWatch({ control: form.control, name: "currentBranchId" }) ?? "";
  const watchedDepartmentId =
    useWatch({ control: form.control, name: "currentDepartmentId" }) ?? "";
  const watchedLocationId =
    useWatch({ control: form.control, name: "currentLocationId" }) ?? "";
  const watchedPicId =
    useWatch({ control: form.control, name: "currentPicEmployeeId" }) ?? "";
  const watchedCategoryId =
    useWatch({ control: form.control, name: "categoryId" }) ?? "";
  const watchedTypeId =
    useWatch({ control: form.control, name: "typeId" }) ?? "";
  const watchedCurrency =
    useWatch({ control: form.control, name: "currency" }) ?? "IDR";

  const [quantity, price, rate] = useWatch({
    control: form.control,
    name: ["quantity", "purchasePrice", "depreciationRate"],
  });
  const values = valuation(Number(quantity), String(price ?? ""), rate);

  const filteredDepartments = useMemo(() => {
    if (!watchedBranchId) return mergedOptions.departments;
    return mergedOptions.departments.filter(
      (opt) => opt.branchId === watchedBranchId,
    );
  }, [mergedOptions.departments, watchedBranchId]);

  const filteredLocations = useMemo(() => {
    if (!watchedBranchId) return mergedOptions.locations;
    return mergedOptions.locations.filter(
      (opt) => opt.branchId === watchedBranchId,
    );
  }, [mergedOptions.locations, watchedBranchId]);

  const filteredEmployees = useMemo(() => {
    if (!watchedBranchId) return mergedOptions.employees;
    return mergedOptions.employees.filter(
      (opt) => opt.branchId === watchedBranchId,
    );
  }, [mergedOptions.employees, watchedBranchId]);

  const filteredTypes = useMemo(() => {
    if (!watchedCategoryId) return mergedOptions.types;
    return mergedOptions.types.filter(
      (opt) => opt.categoryId === watchedCategoryId,
    );
  }, [mergedOptions.types, watchedCategoryId]);

  const selectedCategoryLabel = useMemo(
    () =>
      mergedOptions.categories.find((o) => o.value === watchedCategoryId)
        ?.label ?? "",
    [mergedOptions.categories, watchedCategoryId],
  );

  const selectedTypeLabel = useMemo(
    () =>
      mergedOptions.types.find((o) => o.value === watchedTypeId)?.label ?? "",
    [mergedOptions.types, watchedTypeId],
  );

  const selectedBranchLabel = useMemo(
    () =>
      mergedOptions.branches.find((o) => o.value === watchedBranchId)?.label ??
      "",
    [mergedOptions.branches, watchedBranchId],
  );

  const selectedDepartmentLabel = useMemo(
    () =>
      mergedOptions.departments.find((o) => o.value === watchedDepartmentId)
        ?.label ?? "",
    [mergedOptions.departments, watchedDepartmentId],
  );

  const selectedLocationLabel = useMemo(
    () =>
      mergedOptions.locations.find((o) => o.value === watchedLocationId)
        ?.label ?? "",
    [mergedOptions.locations, watchedLocationId],
  );

  const selectedPicLabel = useMemo(
    () =>
      mergedOptions.employees.find((o) => o.value === watchedPicId)?.label ??
      "",
    [mergedOptions.employees, watchedPicId],
  );

  const previewParams = useMemo<PreviewParams | null>(() => {
    if (mode !== "create") return null;
    if (!watchedBranchId || !watchedCategoryId || !watchedTypeId) return null;

    return {
      requestKey: `${watchedBranchId}:${watchedCategoryId}:${watchedTypeId}`,
      currentBranchId: watchedBranchId,
      categoryId: watchedCategoryId,
      typeId: watchedTypeId,
    };
  }, [mode, watchedBranchId, watchedCategoryId, watchedTypeId]);

  const activePreviewState =
    previewParams && previewState?.requestKey === previewParams.requestKey
      ? previewState
      : null;

  const isPreviewLoading = Boolean(previewParams && !activePreviewState);

  useEffect(() => {
    if (!previewParams) return;

    let active = true;

    generateAssetCodePreview({
      currentBranchId: previewParams.currentBranchId,
      categoryId: previewParams.categoryId,
      typeId: previewParams.typeId,
    })
      .then((result) => {
        if (!active) return;

        if (!result.success) {
          setPreviewState({
            requestKey: previewParams.requestKey,
            status: "error",
            assetCode: "",
            message: result.message,
          });
          return;
        }

        setPreviewState({
          requestKey: previewParams.requestKey,
          status: "success",
          assetCode: result.data.assetCode,
          message: "",
        });
      })
      .catch(() => {
        if (!active) return;

        setPreviewState({
          requestKey: previewParams.requestKey,
          status: "error",
          assetCode: "",
          message: "Gagal membuat pratinjau kode aset.",
        });
      });

    return () => {
      active = false;
    };
  }, [previewParams]);

  const fieldErrors = form.formState.errors;

  const errorEntries = useMemo(() => {
    return (Object.keys(fieldErrors) as (keyof AssetFormInput)[])
      .map((key) => ({
        name: key,
        label: FIELD_LABELS[key] ?? key,
        message: fieldErrors[key]?.message,
      }))
      .filter((entry): entry is { name: keyof AssetFormInput; label: string; message: string } =>
        Boolean(entry.message),
      );
  }, [fieldErrors]);

  const checklistValues: Record<string, string> = {
    name: watchedName,
    categoryId: watchedCategoryId,
    typeId: watchedTypeId,
    currentBranchId: watchedBranchId,
    status: watchedStatus,
    condition: watchedCondition,
  };

  const completedRequiredCount = REQUIRED_CHECKLIST_FIELDS.filter((item) => {
    const val = (checklistValues[item.name] ?? "").trim();
    const minLen = item.name === "name" ? 2 : 1;
    return val.length >= minLen && !fieldErrors[item.name];
  }).length;

  const totalRequiredCount = REQUIRED_CHECKLIST_FIELDS.length;
  const isAllRequiredReady = completedRequiredCount === totalRequiredCount;

  const brandModelSummary = [watchedBrand.trim(), watchedModel.trim()]
    .filter(Boolean)
    .join(" · ");

  async function handleQuickCreateCategory(payload: {
    code: string;
    name: string;
  }): Promise<CreatableMasterSelectResult> {
    const result = await createAssetCategory({
      categoryCode: payload.code,
      name: payload.name,
      description: null,
    });

    if (!result.success) {
      return { success: false, message: result.message };
    }

    const newOption: SelectOption = {
      value: result.data.id,
      label: `${result.data.categoryCode} - ${result.data.name}`,
    };

    setAddedOptions((prev) => ({
      ...prev,
      categories: mergeOptions(prev.categories, [newOption]),
    }));

    message.success("Kategori aset berhasil ditambahkan.");
    return { success: true, option: newOption, message: result.message };
  }

  async function handleQuickCreateType(payload: {
    code: string;
    name: string;
  }): Promise<CreatableMasterSelectResult> {
    if (!watchedCategoryId) {
      return {
        success: false,
        message: "Pilih kategori aset terlebih dahulu.",
      };
    }

    const result = await createAssetType({
      categoryId: watchedCategoryId,
      typeCode: payload.code,
      name: payload.name,
      description: null,
    });

    if (!result.success) {
      return { success: false, message: result.message };
    }

    const newOption: AssetSelectOption = {
      value: result.data.id,
      label: `${result.data.typeCode} - ${result.data.name}`,
      categoryId: result.data.categoryId,
    };

    setAddedOptions((prev) => ({
      ...prev,
      types: mergeOptions(prev.types, [newOption]),
    }));

    message.success("Tipe aset berhasil ditambahkan.");
    return { success: true, option: newOption, message: result.message };
  }

  async function handleQuickCreateBranch(payload: {
    code: string;
    name: string;
    extras: Record<string, string>;
  }): Promise<CreatableMasterSelectResult> {
    const result = await createBranch({
      branchCode: payload.code,
      name: payload.name,
      address: null,
      city: payload.extras.city || null,
      province: null,
      phone: null,
    });

    if (!result.success) {
      return { success: false, message: result.message };
    }

    const newOption: SelectOption = {
      value: result.data.id,
      label: `${result.data.branchCode} - ${result.data.name}`,
    };

    setAddedOptions((prev) => ({
      ...prev,
      branches: mergeOptions(prev.branches, [newOption]),
    }));

    message.success("Cabang berhasil ditambahkan.");
    return { success: true, option: newOption, message: result.message };
  }

  async function handleQuickCreateDepartment(payload: {
    code: string;
    name: string;
  }): Promise<CreatableMasterSelectResult> {
    if (!watchedBranchId) {
      return {
        success: false,
        message: "Pilih cabang terlebih dahulu.",
      };
    }

    const result = await createDepartment({
      branchId: watchedBranchId,
      departmentCode: payload.code,
      name: payload.name,
      description: null,
    });

    if (!result.success) {
      return { success: false, message: result.message };
    }

    const newOption: AssetSelectOption = {
      value: result.data.id,
      label: `${result.data.departmentCode} - ${result.data.name}`,
      branchId: result.data.branchId,
    };

    setAddedOptions((prev) => ({
      ...prev,
      departments: mergeOptions(prev.departments, [newOption]),
    }));

    message.success("Departemen berhasil ditambahkan.");
    return { success: true, option: newOption, message: result.message };
  }

  async function handleQuickCreateLocation(payload: {
    code: string;
    name: string;
    extras: Record<string, string>;
  }): Promise<CreatableMasterSelectResult> {
    if (!watchedBranchId) {
      return {
        success: false,
        message: "Pilih cabang terlebih dahulu.",
      };
    }

    const result = await createLocation({
      branchId: watchedBranchId,
      locationCode: payload.code,
      name: payload.name,
      floor: payload.extras.floor || null,
      room: payload.extras.room || null,
      description: null,
    });

    if (!result.success) {
      return { success: false, message: result.message };
    }

    const newOption: AssetSelectOption = {
      value: result.data.id,
      label: `${result.data.locationCode} - ${result.data.name}`,
      branchId: result.data.branchId,
    };

    setAddedOptions((prev) => ({
      ...prev,
      locations: mergeOptions(prev.locations, [newOption]),
    }));

    message.success("Lokasi berhasil ditambahkan.");
    return { success: true, option: newOption, message: result.message };
  }

  function handleInvalid() {
    requestAnimationFrame(() => {
      errorSummaryRef.current?.focus();
    });
  }

  async function onSubmit(values: AssetFormInput) {
    const intent = submitIntentRef.current;

    startTransition(async () => {
      const result =
        mode === "create"
          ? await createAsset(values)
          : await updateAsset(assetId ?? "", values, version ?? "");

      if (!result.success) {
        message.error(result.message);
        return;
      }

      if (mode === "create" && intent === "saveAndNew") {
        message.success(
          `Aset ${result.data.assetCode} berhasil disimpan. Siap menambahkan aset berikutnya.`,
        );
        form.reset(assetDefaults);
        setPreviewState(null);
        router.refresh();
        requestAnimationFrame(() => {
          focusFormField("name");
        });
        return;
      }

      message.success(
        mode === "create"
          ? `Aset ${result.data.assetCode} berhasil disimpan.`
          : "Perubahan aset berhasil disimpan.",
      );
      router.push(`/assets/${result.data.id}`);
      router.refresh();
    });
  }

  const codePlateClass =
    mode === "edit"
      ? `${styles.codePlate} ${styles.codePlateReady}`
      : activePreviewState?.status === "error"
        ? `${styles.codePlate} ${styles.codePlateError}`
        : activePreviewState?.assetCode
          ? `${styles.codePlate} ${styles.codePlateReady}`
          : styles.codePlate;

  return (
    <form
      onSubmit={(e) => {
        void form.handleSubmit(onSubmit, handleInvalid)(e);
      }}
      noValidate
      className={styles.splitGrid}
    >
      {/* ==================== KOLOM KIRI: SEKSI FORMULIR ==================== */}
      <div className={styles.formColumn}>
        {errorEntries.length > 0 && (
          <div
            ref={errorSummaryRef}
            role="alert"
            tabIndex={-1}
            aria-labelledby="asset-form-error-title"
            className={styles.errorSummary}
          >
            <div className={styles.errorSummaryHead}>
              <WarningCircleIcon size={18} weight="fill" />
              <span id="asset-form-error-title">
                Periksa kembali {errorEntries.length} kolom sebelum menyimpan
              </span>
            </div>
            <ul className={styles.errorSummaryList}>
              {errorEntries.map((entry) => (
                <li key={entry.name}>
                  <button
                    type="button"
                    className={styles.errorSummaryLink}
                    onClick={() => focusFormField(entry.name)}
                  >
                    <strong>{entry.label}:</strong> {entry.message}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Seksi 1: Identitas Aset */}
        <section className={styles.sectionCard} aria-labelledby="sec-identitas">
          <div className={styles.sectionHead}>
            <div className={styles.sectionHeadLeft}>
              <span className={styles.sectionIcon} aria-hidden="true">
                <PackageIcon size={18} weight="duotone" />
              </span>
              <div className={styles.sectionMeta}>
                <h2 id="sec-identitas" className={styles.sectionTitle}>
                  Identitas Aset
                </h2>
                <p className={styles.sectionSubtitle}>
                  Informasi dasar untuk mengenali barang secara unik.
                </p>
              </div>
            </div>
          </div>
          <div className={styles.sectionBody}>
            <div className={styles.fieldGrid}>
              <AssetTextField
                name="name"
                label="Nama aset"
                control={form.control}
                placeholder="Contoh: Laptop ThinkPad X1 Carbon"
                required
              />
              <AssetTextField
                name="quantity"
                label="Jumlah unit"
                control={form.control}
                type="number"
                required
              />
              <AssetTextField
                name="serialNumber"
                label="Nomor seri"
                control={form.control}
                placeholder="Contoh: SN-PF3A9K21"
              />
              <AssetTextField
                name="brand"
                label="Merek"
                control={form.control}
                placeholder="Contoh: Lenovo, Dell, Daikin"
              />
              <AssetTextField
                name="model"
                label="Model"
                control={form.control}
                placeholder="Contoh: Gen 11 / 2026"
              />
            </div>

            <AssetTextField
              name="description"
              label="Deskripsi"
              control={form.control}
              placeholder="Spesifikasi singkat, kelengkapan aksesori, atau catatan identifikasi lain."
              multiline
            />
          </div>
        </section>

        {/* Seksi 2: Klasifikasi & Status */}
        <section
          className={styles.sectionCard}
          aria-labelledby="sec-klasifikasi"
        >
          <div className={styles.sectionHead}>
            <div className={styles.sectionHeadLeft}>
              <span className={styles.sectionIcon} aria-hidden="true">
                <TagIcon size={18} weight="duotone" />
              </span>
              <div className={styles.sectionMeta}>
                <h2 id="sec-klasifikasi" className={styles.sectionTitle}>
                  Klasifikasi &amp; Status
                </h2>
                <p className={styles.sectionSubtitle}>
                  Kategori dan tipe aset membentuk struktur kode aset otomatis.
                </p>
              </div>
            </div>
          </div>
          <div className={styles.sectionBody}>
            <div className={styles.inlineMasterNote}>
              <InfoIcon size={15} />
              <span>
                Kategori atau tipe aset belum terdaftar? Ketik nama pada kolom
                pilihan lalu tekan <strong>Tambah baru</strong>.
              </span>
            </div>

            <div className={styles.fieldGrid}>
              <Controller
                name="categoryId"
                control={form.control}
                render={({ field, fieldState: { error } }) => (
                  <Field
                    id="categoryId"
                    label="Kategori aset"
                    required
                    error={error?.message}
                  >
                    <CreatableMasterSelect
                      id="categoryId"
                      value={String(field.value ?? "")}
                      options={mergedOptions.categories}
                      placeholder="Pilih atau tambah kategori aset"
                      status={error ? "error" : undefined}
                      ariaRequired
                      ariaDescribedBy={error ? "categoryId-error" : undefined}
                      entityLabel="Kategori aset"
                      codeLabel="Kode kategori"
                      codePlaceholder="ELK"
                      codeMinLength={2}
                      codeMaxLength={5}
                      onBlur={field.onBlur}
                      onChange={(nextCategoryId) => {
                        field.onChange(nextCategoryId);
                        const currentType = mergedOptions.types.find(
                          (t) => t.value === form.getValues("typeId"),
                        );
                        if (
                          !nextCategoryId ||
                          (currentType &&
                            currentType.categoryId !== nextCategoryId)
                        ) {
                          form.setValue("typeId", "", {
                            shouldValidate: form.formState.isSubmitted,
                          });
                        }
                      }}
                      onCreate={handleQuickCreateCategory}
                    />
                  </Field>
                )}
              />

              <Controller
                name="typeId"
                control={form.control}
                render={({ field, fieldState: { error } }) => (
                  <Field
                    id="typeId"
                    label="Tipe aset"
                    required
                    error={error?.message}
                  >
                    <CreatableMasterSelect
                      id="typeId"
                      value={String(field.value ?? "")}
                      options={filteredTypes}
                      placeholder={
                        watchedCategoryId
                          ? "Pilih atau tambah tipe aset"
                          : "Pilih tipe aset"
                      }
                      status={error ? "error" : undefined}
                      ariaRequired
                      ariaDescribedBy={error ? "typeId-error" : undefined}
                      entityLabel="Tipe aset"
                      codeLabel="Kode tipe"
                      codePlaceholder="LPT"
                      codeMinLength={2}
                      codeMaxLength={8}
                      parentMissingHint={
                        !watchedCategoryId
                          ? "Pilih kategori aset terlebih dahulu untuk menambahkan tipe aset baru."
                          : undefined
                      }
                      parentContextLabel={
                        selectedCategoryLabel
                          ? `Kategori: ${selectedCategoryLabel}`
                          : undefined
                      }
                      onBlur={field.onBlur}
                      onChange={(nextTypeId) => {
                        field.onChange(nextTypeId);
                        if (nextTypeId && !form.getValues("categoryId")) {
                          const matched = mergedOptions.types.find(
                            (t) => t.value === nextTypeId,
                          );
                          if (matched?.categoryId) {
                            form.setValue("categoryId", matched.categoryId, {
                              shouldValidate: true,
                            });
                          }
                        }
                      }}
                      onCreate={handleQuickCreateType}
                    />
                  </Field>
                )}
              />

              <AssetTextField
                name="status"
                label="Status"
                control={form.control}
                placeholder="Pilih status aset"
                required
                options={assetStatusOptions.filter(
                  ({ value }) =>
                    value !== "IN_TRANSFER" || defaultValues?.status === value,
                )}
              />

              <AssetTextField
                name="condition"
                label="Kondisi"
                control={form.control}
                placeholder="Pilih kondisi aset"
                required
                options={assetConditionOptions}
              />
            </div>
          </div>
        </section>

        {/* Seksi 3: Penempatan & Penanggung Jawab */}
        <section
          className={styles.sectionCard}
          aria-labelledby="sec-penempatan"
        >
          <div className={styles.sectionHead}>
            <div className={styles.sectionHeadLeft}>
              <span className={styles.sectionIcon} aria-hidden="true">
                <MapPinIcon size={18} weight="duotone" />
              </span>
              <div className={styles.sectionMeta}>
                <h2 id="sec-penempatan" className={styles.sectionTitle}>
                  Penempatan &amp; Penanggung Jawab
                </h2>
                <p className={styles.sectionSubtitle}>
                  Tentukan cabang, departemen, lokasi penyimpanan, dan PIC aset.
                </p>
              </div>
            </div>
          </div>
          <div className={styles.sectionBody}>
            <div className={styles.fieldGrid}>
              <Controller
                name="currentBranchId"
                control={form.control}
                render={({ field, fieldState: { error } }) => (
                  <Field
                    id="currentBranchId"
                    label="Cabang"
                    required
                    error={error?.message}
                  >
                    <CreatableMasterSelect
                      id="currentBranchId"
                      value={String(field.value ?? "")}
                      options={mergedOptions.branches}
                      placeholder="Pilih atau tambah cabang"
                      status={error ? "error" : undefined}
                      ariaRequired
                      ariaDescribedBy={
                        error ? "currentBranchId-error" : undefined
                      }
                      entityLabel="Cabang"
                      codeLabel="Kode cabang"
                      codePlaceholder="JKT"
                      codeMinLength={2}
                      codeMaxLength={5}
                      extraFields={[
                        {
                          key: "city",
                          label: "Kota (opsional)",
                          placeholder: "Contoh: Jakarta Selatan",
                        },
                      ]}
                      onBlur={field.onBlur}
                      onChange={(nextBranchId) => {
                        field.onChange(nextBranchId);
                        const dept = mergedOptions.departments.find(
                          (d) =>
                            d.value === form.getValues("currentDepartmentId"),
                        );
                        if (
                          !nextBranchId ||
                          (dept && dept.branchId !== nextBranchId)
                        ) {
                          form.setValue("currentDepartmentId", "");
                        }
                        const loc = mergedOptions.locations.find(
                          (l) =>
                            l.value === form.getValues("currentLocationId"),
                        );
                        if (
                          !nextBranchId ||
                          (loc && loc.branchId !== nextBranchId)
                        ) {
                          form.setValue("currentLocationId", "");
                        }
                        const emp = mergedOptions.employees.find(
                          (e) =>
                            e.value === form.getValues("currentPicEmployeeId"),
                        );
                        if (
                          !nextBranchId ||
                          (emp && emp.branchId !== nextBranchId)
                        ) {
                          form.setValue("currentPicEmployeeId", "");
                        }
                      }}
                      onCreate={handleQuickCreateBranch}
                    />
                  </Field>
                )}
              />

              <Controller
                name="currentDepartmentId"
                control={form.control}
                render={({ field, fieldState: { error } }) => (
                  <Field
                    id="currentDepartmentId"
                    label="Departemen"
                    error={error?.message}
                  >
                    <CreatableMasterSelect
                      id="currentDepartmentId"
                      value={String(field.value ?? "")}
                      options={filteredDepartments}
                      placeholder={
                        watchedBranchId
                          ? "Pilih atau tambah departemen"
                          : "Pilih departemen"
                      }
                      status={error ? "error" : undefined}
                      ariaDescribedBy={
                        error ? "currentDepartmentId-error" : undefined
                      }
                      entityLabel="Departemen"
                      codeLabel="Kode departemen"
                      codePlaceholder="GA"
                      codeMinLength={2}
                      codeMaxLength={10}
                      parentMissingHint={
                        !watchedBranchId
                          ? "Pilih cabang terlebih dahulu untuk menambahkan departemen baru."
                          : undefined
                      }
                      parentContextLabel={
                        selectedBranchLabel
                          ? `Cabang: ${selectedBranchLabel}`
                          : undefined
                      }
                      onBlur={field.onBlur}
                      onChange={(nextDepartmentId) => {
                        field.onChange(nextDepartmentId);
                        if (
                          nextDepartmentId &&
                          !form.getValues("currentBranchId")
                        ) {
                          const matched = mergedOptions.departments.find(
                            (d) => d.value === nextDepartmentId,
                          );
                          if (matched?.branchId) {
                            form.setValue("currentBranchId", matched.branchId, {
                              shouldValidate: true,
                            });
                          }
                        }
                      }}
                      onCreate={handleQuickCreateDepartment}
                    />
                  </Field>
                )}
              />

              <Controller
                name="currentLocationId"
                control={form.control}
                render={({ field, fieldState: { error } }) => (
                  <Field
                    id="currentLocationId"
                    label="Lokasi"
                    error={error?.message}
                  >
                    <CreatableMasterSelect
                      id="currentLocationId"
                      value={String(field.value ?? "")}
                      options={filteredLocations}
                      placeholder={
                        watchedBranchId
                          ? "Pilih atau tambah lokasi"
                          : "Pilih lokasi"
                      }
                      status={error ? "error" : undefined}
                      ariaDescribedBy={
                        error ? "currentLocationId-error" : undefined
                      }
                      entityLabel="Lokasi"
                      codeLabel="Kode lokasi"
                      codePlaceholder="GDG01"
                      codeMinLength={2}
                      codeMaxLength={10}
                      parentMissingHint={
                        !watchedBranchId
                          ? "Pilih cabang terlebih dahulu untuk menambahkan lokasi baru."
                          : undefined
                      }
                      parentContextLabel={
                        selectedBranchLabel
                          ? `Cabang: ${selectedBranchLabel}`
                          : undefined
                      }
                      extraFields={[
                        {
                          key: "floor",
                          label: "Lantai (opsional)",
                          placeholder: "Contoh: Lantai 2",
                        },
                        {
                          key: "room",
                          label: "Ruangan (opsional)",
                          placeholder: "Contoh: Ruang Server",
                        },
                      ]}
                      onBlur={field.onBlur}
                      onChange={(nextLocationId) => {
                        field.onChange(nextLocationId);
                        if (
                          nextLocationId &&
                          !form.getValues("currentBranchId")
                        ) {
                          const matched = mergedOptions.locations.find(
                            (l) => l.value === nextLocationId,
                          );
                          if (matched?.branchId) {
                            form.setValue("currentBranchId", matched.branchId, {
                              shouldValidate: true,
                            });
                          }
                        }
                      }}
                      onCreate={handleQuickCreateLocation}
                    />
                  </Field>
                )}
              />

              <AssetTextField
                name="currentPicEmployeeId"
                label="PIC aset"
                control={form.control}
                placeholder="Pilih karyawan penanggung jawab"
                options={filteredEmployees}
                onValueChange={(nextPicId) => {
                  if (nextPicId && !form.getValues("currentBranchId")) {
                    const matched = mergedOptions.employees.find(
                      (e) => e.value === nextPicId,
                    );
                    if (matched?.branchId) {
                      form.setValue("currentBranchId", matched.branchId, {
                        shouldValidate: true,
                      });
                    }
                  }
                }}
              />
            </div>
          </div>
        </section>

        {/* Seksi 4: Pembelian & Garansi */}
        <section
          className={styles.sectionCard}
          aria-labelledby="sec-pembelian"
        >
          <div className={styles.sectionHead}>
            <div className={styles.sectionHeadLeft}>
              <span className={styles.sectionIcon} aria-hidden="true">
                <ReceiptIcon size={18} weight="duotone" />
              </span>
              <div className={styles.sectionMeta}>
                <h2 id="sec-pembelian" className={styles.sectionTitle}>
                  Pembelian &amp; Garansi
                </h2>
                <p className={styles.sectionSubtitle}>
                  Catat nilai perolehan, faktur, dan masa berlaku garansi.
                </p>
              </div>
            </div>
            <span className={styles.optionalBadge}>Opsional</span>
          </div>
          <div className={styles.sectionBody}>
            <div className={styles.fieldGrid}>
              <AssetTextField
                name="purchaseDate"
                label="Tanggal pembelian"
                control={form.control}
                type="date"
                placeholder="Pilih tanggal pembelian"
              />
              <AssetTextField
                name="supplierName"
                label="Pemasok"
                control={form.control}
                placeholder="Contoh: PT Mitra Teknologi Nusantara"
              />
              <AssetTextField
                name="invoiceNumber"
                label="Nomor faktur"
                control={form.control}
                placeholder="Contoh: INV/2026/12/001"
              />
              <AssetTextField
                name="purchasePrice"
                label="Harga per unit"
                control={form.control}
                type="number"
                prefix={watchedCurrency || "IDR"}
                placeholder="0"
              />
              <AssetTextField
                name="currency"
                label="Mata uang"
                control={form.control}
                uppercase
                maxLength={3}
                placeholder="IDR"
              />
              <AssetTextField
                name="depreciationRate"
                label="Penyusutan per tahun (%)"
                control={form.control}
                type="number"
                placeholder="Contoh: 20"
              />
              <AssetTextField
                name="warrantyStartDate"
                label="Awal garansi"
                control={form.control}
                type="date"
                placeholder="Pilih tanggal mulai garansi"
              />
              <AssetTextField
                name="warrantyEndDate"
                label="Akhir garansi"
                control={form.control}
                type="date"
                placeholder="Pilih tanggal akhir garansi"
              />
            </div>

            <div aria-live="polite">
              {values && (
                <strong>
                  Total pembelian {watchedCurrency} {formatAmount(values.total)}
                  {Number(rate) > 0 && " · Penyusutan per tahun " + watchedCurrency + " " + formatAmount(values.annual)}
                </strong>
              )}
              <p className={styles.sectionSubtitle}>
                Satu kode dan QR berlaku untuk seluruh unit. Penyusutan dihitung dari total pembelian setiap tahun penuh hingga nilai buku nol.
              </p>
            </div>
            <AssetTextField
              name="purchaseNotes"
              label="Catatan pembelian"
              control={form.control}
              placeholder="Contoh: Termasuk perpanjangan garansi resmi 2 tahun."
              multiline
            />
          </div>
        </section>
      </div>

      {/* ==================== KOLOM KANAN: PRATINJAU & CHECKLIST ==================== */}
      <aside
        className={styles.summaryRail}
        aria-label="Ringkasan label dan kelengkapan aset"
      >
        <div className={styles.tagCard}>
          <div className={styles.tagCardHead}>
            <span className={styles.tagCardLabel}>
              <IdentificationCardIcon size={16} weight="duotone" />
              Pratinjau Label Aset
            </span>
            <span className={styles.tagModeBadge}>
              {mode === "edit" ? "Kode tetap" : "Otomatis"}
            </span>
          </div>

          <div className={codePlateClass} aria-live="polite">
            {mode === "edit" ? (
              <>
                <span className={styles.codePlateCaption}>Kode aset aktif</span>
                <span className={styles.codePlateValue}>
                  {assetCode || "-"}
                </span>
                <span className={styles.codePlatePlaceholder}>
                  Kode tetap sama agar label dan kode QR lama tetap berlaku.
                </span>
              </>
            ) : isPreviewLoading ? (
              <span className={styles.codePlatePlaceholder}>
                <Spin size="small" /> Menyiapkan kode aset...
              </span>
            ) : activePreviewState?.status === "error" ? (
              <span className={styles.codePlateWarning}>
                {activePreviewState.message}
              </span>
            ) : activePreviewState?.assetCode ? (
              <>
                <span className={styles.codePlateCaption}>
                  Pratinjau kode aset
                </span>
                <span className={styles.codePlateValue}>
                  {activePreviewState.assetCode}
                </span>
              </>
            ) : (
              <>
                <span className={styles.codePlateCaption}>
                  Menunggu klasifikasi
                </span>
                <span className={styles.codePlatePlaceholder}>
                  Pilih kategori aset, tipe aset, dan cabang untuk melihat kode
                  aset.
                </span>
              </>
            )}
          </div>

          <div className={styles.tagPreviewInfo}>
            <div
              className={`${styles.tagAssetName} ${
                !watchedName.trim() ? styles.tagAssetNameEmpty : ""
              }`}
            >
              {watchedName.trim() || "Nama aset belum diisi"}
            </div>
            {brandModelSummary && (
              <div className={styles.tagAssetSub}>{brandModelSummary}</div>
            )}

            <div className={styles.tagChipRow}>
              <AssetStatusChip status={watchedStatus} />
              <AssetConditionChip condition={watchedCondition} />
            </div>

            <div className={styles.tagSpecList}>
              <div className={styles.tagSpecRow}>
                <span className={styles.tagSpecKey}>Klasifikasi</span>
                <span
                  className={`${styles.tagSpecVal} ${
                    !selectedCategoryLabel && !selectedTypeLabel
                      ? styles.tagSpecEmpty
                      : ""
                  }`}
                >
                  {selectedCategoryLabel || selectedTypeLabel
                    ? [selectedCategoryLabel, selectedTypeLabel]
                        .filter(Boolean)
                        .join(" / ")
                    : "Belum dipilih"}
                </span>
              </div>
              <div className={styles.tagSpecRow}>
                <span className={styles.tagSpecKey}>Cabang</span>
                <span
                  className={`${styles.tagSpecVal} ${
                    !selectedBranchLabel ? styles.tagSpecEmpty : ""
                  }`}
                >
                  {selectedBranchLabel || "Belum dipilih"}
                </span>
              </div>
              <div className={styles.tagSpecRow}>
                <span className={styles.tagSpecKey}>Departemen</span>
                <span
                  className={`${styles.tagSpecVal} ${
                    !selectedDepartmentLabel ? styles.tagSpecEmpty : ""
                  }`}
                >
                  {selectedDepartmentLabel || "—"}
                </span>
              </div>
              <div className={styles.tagSpecRow}>
                <span className={styles.tagSpecKey}>Lokasi</span>
                <span
                  className={`${styles.tagSpecVal} ${
                    !selectedLocationLabel ? styles.tagSpecEmpty : ""
                  }`}
                >
                  {selectedLocationLabel || "—"}
                </span>
              </div>
              <div className={styles.tagSpecRow}>
                <span className={styles.tagSpecKey}>PIC aset</span>
                <span
                  className={`${styles.tagSpecVal} ${
                    !selectedPicLabel ? styles.tagSpecEmpty : ""
                  }`}
                >
                  {selectedPicLabel || "—"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.checklistCard}>
          <div className={styles.checklistHead}>
            <span className={styles.checklistTitle}>Kelengkapan Wajib</span>
            <span
              className={`${styles.checklistCount} ${
                isAllRequiredReady ? styles.checklistCountDone : ""
              }`}
            >
              {completedRequiredCount}/{totalRequiredCount}
            </span>
          </div>

          <div className={styles.progressTrack} aria-hidden="true">
            <div
              className={`${styles.progressFill} ${
                isAllRequiredReady ? styles.progressFillDone : ""
              }`}
              style={{
                width: `${(completedRequiredCount / totalRequiredCount) * 100}%`,
              }}
            />
          </div>

          <div className={styles.checklistItems}>
            {REQUIRED_CHECKLIST_FIELDS.map((item) => {
              const hasErr = Boolean(fieldErrors[item.name]);
              const rawVal = (checklistValues[item.name] ?? "").trim();
              const isDone =
                !hasErr && rawVal.length >= (item.name === "name" ? 2 : 1);

              return (
                <button
                  key={item.name}
                  type="button"
                  className={styles.checklistBtn}
                  onClick={() => focusFormField(item.name)}
                >
                  <span className={styles.checklistItemLeft}>
                    {hasErr ? (
                      <WarningCircleIcon
                        size={16}
                        weight="fill"
                        className={styles.checklistIconError}
                      />
                    ) : isDone ? (
                      <CheckCircleIcon
                        size={16}
                        weight="fill"
                        className={styles.checklistIconDone}
                      />
                    ) : (
                      <CircleIcon
                        size={16}
                        weight="regular"
                        className={styles.checklistIconPending}
                      />
                    )}
                    <span>{item.label}</span>
                  </span>
                  <span
                    className={`${styles.checklistItemStatus} ${
                      hasErr ? styles.checklistItemStatusError : ""
                    }`}
                  >
                    {hasErr ? "Perbaiki" : isDone ? "Lengkap" : "Wajib"}
                    {!isDone && (
                      <CaretRightIcon
                        size={11}
                        style={{ marginLeft: 3, verticalAlign: "-1px" }}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className={styles.actionStack}>
            <div className={styles.actionPrimaryRow}>
              <Button
                htmlType="submit"
                type="primary"
                block
                loading={isPending}
                icon={<FloppyDiskIcon size={17} />}
                onClick={() => {
                  submitIntentRef.current = "save";
                }}
              >
                {mode === "create" ? "Simpan Aset" : "Simpan Perubahan"}
              </Button>

              {mode === "create" && (
                <Button
                  block
                  disabled={isPending}
                  onClick={() => {
                    submitIntentRef.current = "saveAndNew";
                    void form.handleSubmit(onSubmit, handleInvalid)();
                  }}
                >
                  Simpan &amp; Tambah Lagi
                </Button>
              )}
            </div>

            <Button
              block
              type="text"
              disabled={isPending}
              onClick={() => {
                if (mode === "create") {
                  router.push("/assets");
                } else {
                  router.back();
                }
              }}
            >
              Batal
            </Button>
          </div>
        </div>
      </aside>
    </form>
  );
}
