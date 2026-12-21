"use client";
import {
  App,
  Alert,
  Button,
  Card,
  DatePicker,
  Input,
  InputNumber,
  Select,
  Spin,
} from "antd";
import { CalendarBlankIcon } from "@phosphor-icons/react/dist/csr/CalendarBlank";
import dayjs from "dayjs";
import { Field } from "@/components/form/Field";

import { useEffect, useMemo, useState, useTransition } from "react";
import { Controller, useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";

import {
  createAsset,
  generateAssetCodePreview,
  updateAsset,
} from "@/features/assets/actions";
import type { AssetFormOptions } from "@/features/assets/options/actions";
import {
  assetConditionOptions,
  assetDefaults,
  assetFormSchema,
  assetStatusOptions,
  type AssetFormInput,
} from "@/features/assets/schemas";
import type { SelectOption } from "@/types/datagrid";

type AssetFormProps = {
  mode: "create" | "edit";
  assetId?: string;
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

function AssetField({
  name,
  label,
  control,
  required,
  multiline,
  type,
  options,
  onValueChange,
}: {
  name: keyof AssetFormInput;
  label: string;
  control: ReturnType<typeof useForm<AssetFormInput>>["control"];
  required?: boolean;
  multiline?: boolean;
  type?: "number" | "date";
  options?: SelectOption[];
  onValueChange?: (value: string) => void;
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => {
        const value = String(field.value ?? "");
        const props = {
          ...field,
          id: name,
          value,
          status: error ? ("error" as const) : undefined,
          "aria-required": required,
          "aria-describedby": error ? name + "-error" : undefined,
        };
        return (
          <Field
            id={name}
            label={label}
            required={required}
            error={error?.message}
          >
            {options ? (
              <Select
                {...props}
                allowClear
                showSearch={{ optionFilterProp: "label" }}
                options={options}
                placeholder="Pilih"
                value={value || undefined}
                onChange={(v) => {
                  field.onChange(v ?? "");
                  onValueChange?.(v ?? "");
                }}
              />
            ) : type === "date" ? (
              <DatePicker
                {...props}
                value={value ? dayjs(value) : null}
                format="DD/MM/YYYY"
                suffix={<CalendarBlankIcon size={18} />}
                onChange={(date) =>
                  field.onChange(date?.format("YYYY-MM-DD") ?? "")
                }
              />
            ) : type === "number" ? (
              <InputNumber
                {...props}
                stringMode
                min="0"
                value={value || null}
                onChange={(v) => field.onChange(v ?? "")}
              />
            ) : multiline ? (
              <Input.TextArea {...props} rows={3} />
            ) : (
              <Input {...props} />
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
  defaultValues = assetDefaults,
  options,
}: AssetFormProps) {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [previewState, setPreviewState] = useState<PreviewState | null>(null);

  const { message } = App.useApp();
  const form = useForm<AssetFormInput>({
    resolver: zodResolver(
      assetFormSchema,
    ) as unknown as Resolver<AssetFormInput>,
    defaultValues,
  });

  const watchedBranchId = useWatch({
    control: form.control,
    name: "currentBranchId",
  });

  const watchedCategoryId = useWatch({
    control: form.control,
    name: "categoryId",
  });

  const watchedTypeId = useWatch({
    control: form.control,
    name: "typeId",
  });

  const filteredDepartments = useMemo(() => {
    if (!watchedBranchId) return options.departments;
    return options.departments.filter(
      (option) => option.branchId === watchedBranchId,
    );
  }, [options.departments, watchedBranchId]);

  const filteredLocations = useMemo(() => {
    if (!watchedBranchId) return options.locations;
    return options.locations.filter(
      (option) => option.branchId === watchedBranchId,
    );
  }, [options.locations, watchedBranchId]);

  const filteredEmployees = useMemo(() => {
    if (!watchedBranchId) return options.employees;
    return options.employees.filter(
      (option) => option.branchId === watchedBranchId,
    );
  }, [options.employees, watchedBranchId]);

  const filteredTypes = useMemo(() => {
    if (!watchedCategoryId) return options.types;
    return options.types.filter(
      (option) => option.categoryId === watchedCategoryId,
    );
  }, [options.types, watchedCategoryId]);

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

  async function onSubmit(values: AssetFormInput) {
    startTransition(async () => {
      const result =
        mode === "create"
          ? await createAsset(values)
          : await updateAsset(assetId ?? "", values);

      if (!result.success) {
        message.error(result.message);
        return;
      }

      router.push(`/assets/${result.data.id}`);
      router.refresh();
    });
  }

  return (
    <form className="stack" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <Alert
        showIcon
        type={activePreviewState?.status === "error" ? "warning" : "info"}
        title={
          mode === "edit" ? (
            "Kode aset tetap sama agar label dan QR lama tetap berlaku."
          ) : isPreviewLoading ? (
            <span>
              <Spin size="small" /> Menyiapkan kode aset
            </span>
          ) : activePreviewState?.status === "error" ? (
            activePreviewState.message
          ) : activePreviewState?.assetCode ? (
            <span>
              Pratinjau kode aset{" "}
              <strong className="asset-code">
                {activePreviewState.assetCode}
              </strong>
            </span>
          ) : (
            "Pilih cabang, kategori, dan tipe untuk melihat kode aset."
          )
        }
      />
      <Card title="Identitas aset">
        <div className="stack">
          <div className="fields">
            <AssetField
              name="name"
              label="Nama aset"
              control={form.control}
              required
            />
            <AssetField
              name="serialNumber"
              label="Nomor seri"
              control={form.control}
            />
            <AssetField name="brand" label="Merek" control={form.control} />
            <AssetField name="model" label="Model" control={form.control} />
          </div>

          <AssetField
            name="description"
            label="Deskripsi"
            control={form.control}
            multiline
          />
        </div>
      </Card>

      <Card title="Kategori dan status">
        <div className="stack">
          <div className="fields">
            <AssetField
              name="categoryId"
              label="Kategori aset"
              control={form.control}
              options={options.categories}
              required
              onValueChange={() => {
                form.setValue("typeId", "");
              }}
            />

            <AssetField
              name="typeId"
              label="Tipe aset"
              control={form.control}
              options={filteredTypes}
              required
            />

            <AssetField
              name="status"
              label="Status"
              control={form.control}
              required
              options={assetStatusOptions.filter(
                ({ value }) =>
                  value !== "IN_TRANSFER" || defaultValues?.status === value,
              )}
            />

            <AssetField
              name="condition"
              label="Kondisi"
              control={form.control}
              required
              options={assetConditionOptions}
            />
          </div>
        </div>
      </Card>

      <Card title="Lokasi dan PIC">
        <div className="stack">
          <div className="fields">
            <AssetField
              name="currentBranchId"
              label="Cabang"
              control={form.control}
              options={options.branches}
              required
              onValueChange={() => {
                form.setValue("currentDepartmentId", "");
                form.setValue("currentLocationId", "");
                form.setValue("currentPicEmployeeId", "");
              }}
            />

            <AssetField
              name="currentDepartmentId"
              label="Departemen"
              control={form.control}
              options={filteredDepartments}
            />

            <AssetField
              name="currentLocationId"
              label="Lokasi"
              control={form.control}
              options={filteredLocations}
            />

            <AssetField
              name="currentPicEmployeeId"
              label="PIC aset"
              control={form.control}
              options={filteredEmployees}
            />
          </div>
        </div>
      </Card>

      <Card title="Pembelian dan garansi">
        <div className="stack">
          <div className="fields">
            <AssetField
              name="purchaseDate"
              label="Tanggal pembelian"
              control={form.control}
              type="date"
            />
            <AssetField
              name="supplierName"
              label="Pemasok"
              control={form.control}
            />
            <AssetField
              name="invoiceNumber"
              label="Nomor faktur"
              control={form.control}
            />
            <AssetField
              name="purchasePrice"
              label="Harga pembelian"
              control={form.control}
              type="number"
            />
            <AssetField
              name="currency"
              label="Mata uang"
              control={form.control}
            />
            <AssetField
              name="warrantyStartDate"
              label="Awal garansi"
              control={form.control}
              type="date"
            />
            <AssetField
              name="warrantyEndDate"
              label="Akhir garansi"
              control={form.control}
              type="date"
            />
          </div>

          <AssetField
            name="purchaseNotes"
            label="Catatan pembelian"
            control={form.control}
            multiline
          />
        </div>
      </Card>

      <div className="actions">
        <Button disabled={isPending} onClick={() => router.back()}>
          Batal
        </Button>
        <Button htmlType="submit" type="primary" loading={isPending}>
          Simpan aset
        </Button>
      </div>
    </form>
  );
}
