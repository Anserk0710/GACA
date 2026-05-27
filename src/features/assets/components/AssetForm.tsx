"use client";

import { useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { Controller, useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";

import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import MenuItem from "@mui/material/MenuItem";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import {
  createAsset,
  generateAssetCodePreview,
  updateAsset,
} from "@/features/assets/actions";
import type {
  AssetFormOptions,
  AssetSelectOption,
} from "@/features/assets/options/actions";
import {
  assetConditionOptions,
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

const fallbackDefaultValues: AssetFormInput = {
  name: "",
  brand: "",
  model: "",
  serialNumber: "",
  description: "",

  status: "AVAILABLE",
  condition: "GOOD",

  categoryId: "",
  typeId: "",
  currentBranchId: "",
  currentDepartmentId: "",
  currentLocationId: "",
  currentPicEmployeeId: "",

  purchaseDate: "",
  supplierName: "",
  invoiceNumber: "",
  purchasePrice: "",
  currency: "IDR",
  warrantyStartDate: "",
  warrantyEndDate: "",
  purchaseNotes: "",
};

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Card variant="outlined" sx={{ borderRadius: 3 }}>
      <CardContent>
        <Stack spacing={2.5}>
          <Box>
            <Typography
              variant="h6"
              sx={{
                fontWeight: 700,
              }}
            >
              {title}
            </Typography>

            {description ? (
              <Typography variant="body2" color="text.secondary">
                {description}
              </Typography>
            ) : null}
          </Box>

          <Divider />

          {children}
        </Stack>
      </CardContent>
    </Card>
  );
}

function FieldGrid({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" },
        gap: 2,
      }}
    >
      {children}
    </Box>
  );
}

function ControlledTextField({
  name,
  label,
  control,
  required,
  multiline,
  type = "text",
}: {
  name: keyof AssetFormInput;
  label: string;
  control: ReturnType<typeof useForm<AssetFormInput>>["control"];
  required?: boolean;
  multiline?: boolean;
  type?: string;
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          value={field.value ?? ""}
          label={label}
          required={required}
          type={type}
          multiline={multiline}
          minRows={multiline ? 3 : undefined}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message}
          slotProps={
            type === "date"
              ? {
                  inputLabel: {
                    shrink: true,
                  },
                }
              : undefined
          }
        />
      )}
    />
  );
}

function ControlledSelectField({
  name,
  label,
  control,
  options,
  required,
}: {
  name: keyof AssetFormInput;
  label: string;
  control: ReturnType<typeof useForm<AssetFormInput>>["control"];
  options: SelectOption[];
  required?: boolean;
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <TextField
          {...field}
          value={field.value ?? ""}
          select
          label={label}
          required={required}
          error={Boolean(fieldState.error)}
          helperText={fieldState.error?.message}
        >
          {options.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      )}
    />
  );
}

function ControlledAutocompleteField({
  name,
  label,
  control,
  options,
  required,
  onValueChange,
}: {
  name: keyof AssetFormInput;
  label: string;
  control: ReturnType<typeof useForm<AssetFormInput>>["control"];
  options: AssetSelectOption[] | SelectOption[];
  required?: boolean;
  onValueChange?: (value: string) => void;
}) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const selectedOption =
          options.find((option) => option.value === field.value) ?? null;

        return (
          <Autocomplete
            options={options}
            value={selectedOption}
            isOptionEqualToValue={(option, value) => option.value === value.value}
            onChange={(_, value) => {
              const nextValue = value?.value ?? "";
              field.onChange(nextValue);
              onValueChange?.(nextValue);
            }}
            getOptionLabel={(option) => option.label}
            renderInput={(params) => (
              <TextField
                {...params}
                label={label}
                required={required}
                error={Boolean(fieldState.error)}
                helperText={fieldState.error?.message}
              />
            )}
          />
        );
      }}
    />
  );
}

export function AssetForm({
  mode,
  assetId,
  defaultValues = fallbackDefaultValues,
  options,
}: AssetFormProps) {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [previewState, setPreviewState] = useState<PreviewState | null>(null);

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    severity: "success" | "error";
    message: string;
  }>({
    open: false,
    severity: "success",
    message: "",
  });

  const form = useForm<AssetFormInput>({
    resolver: zodResolver(assetFormSchema) as unknown as Resolver<AssetFormInput>,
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
    return options.departments.filter((option) => option.branchId === watchedBranchId);
  }, [options.departments, watchedBranchId]);

  const filteredLocations = useMemo(() => {
    if (!watchedBranchId) return options.locations;
    return options.locations.filter((option) => option.branchId === watchedBranchId);
  }, [options.locations, watchedBranchId]);

  const filteredEmployees = useMemo(() => {
    if (!watchedBranchId) return options.employees;
    return options.employees.filter((option) => option.branchId === watchedBranchId);
  }, [options.employees, watchedBranchId]);

  const filteredTypes = useMemo(() => {
    if (!watchedCategoryId) return options.types;
    return options.types.filter((option) => option.categoryId === watchedCategoryId);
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
          message: "Gagal membuat preview kode asset.",
        });
      });

    return () => {
      active = false;
    };
  }, [previewParams]);

  function showError(message: string) {
    setSnackbar({ open: true, severity: "error", message });
  }

  async function onSubmit(values: AssetFormInput) {
    startTransition(() => {
      void (async () => {
        const result =
          mode === "create"
            ? await createAsset(values)
            : await updateAsset(assetId ?? "", values);

        if (!result.success) {
          showError(result.message);
          return;
        }

        router.push(`/assets/${result.data.id}`);
        router.refresh();
      })();
    });
  }

  return (
    <>
      <Box component="form" onSubmit={form.handleSubmit(onSubmit)}>
        <Stack spacing={3}>
          {mode === "create" ? (
            <Alert severity={activePreviewState?.status === "error" ? "warning" : "info"}>
              {!previewParams ? (
                "Kode asset akan dibuat otomatis setelah cabang, kategori, dan type dipilih."
              ) : isPreviewLoading ? (
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{
                    alignItems: "center",
                  }}
                >
                  <CircularProgress size={16} />
                  <span>Membuat preview kode asset...</span>
                </Stack>
              ) : activePreviewState?.status === "error" ? (
                activePreviewState.message
              ) : activePreviewState?.assetCode ? (
                `Preview kode asset: ${activePreviewState.assetCode}`
              ) : (
                "Kode asset akan dibuat otomatis setelah cabang, kategori, dan type dipilih."
              )}
            </Alert>
          ) : (
            <Alert severity="info">
              Kode asset tidak diubah saat edit untuk menjaga konsistensi label,
              histori, dan QR asset.
            </Alert>
          )}

          <Section
            title="Informasi Asset"
            description="Isi identitas utama asset."
          >
            <FieldGrid>
              <ControlledTextField
                name="name"
                label="Nama Asset"
                control={form.control}
                required
              />
              <ControlledTextField
                name="serialNumber"
                label="Serial Number"
                control={form.control}
              />
              <ControlledTextField
                name="brand"
                label="Brand"
                control={form.control}
              />
              <ControlledTextField
                name="model"
                label="Model"
                control={form.control}
              />
            </FieldGrid>

            <ControlledTextField
              name="description"
              label="Deskripsi"
              control={form.control}
              multiline
            />
          </Section>

          <Section
            title="Kategori dan Status"
            description="Pilih kategori, type, status, dan kondisi asset."
          >
            <FieldGrid>
              <ControlledAutocompleteField
                name="categoryId"
                label="Kategori Asset"
                control={form.control}
                options={options.categories}
                required
                onValueChange={() => {
                  form.setValue("typeId", "");
                }}
              />

              <ControlledAutocompleteField
                name="typeId"
                label="Type Asset"
                control={form.control}
                options={filteredTypes}
                required
              />

              <ControlledSelectField
                name="status"
                label="Status"
                control={form.control}
                required
                options={assetStatusOptions}
              />

              <ControlledSelectField
                name="condition"
                label="Kondisi"
                control={form.control}
                required
                options={assetConditionOptions}
              />
            </FieldGrid>
          </Section>

          <Section
            title="Lokasi dan PIC"
            description="Tentukan cabang, department, lokasi, dan PIC asset saat ini."
          >
            <FieldGrid>
              <ControlledAutocompleteField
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

              <ControlledAutocompleteField
                name="currentDepartmentId"
                label="Department"
                control={form.control}
                options={filteredDepartments}
              />

              <ControlledAutocompleteField
                name="currentLocationId"
                label="Lokasi"
                control={form.control}
                options={filteredLocations}
              />

              <ControlledAutocompleteField
                name="currentPicEmployeeId"
                label="PIC Asset"
                control={form.control}
                options={filteredEmployees}
              />
            </FieldGrid>
          </Section>

          <Section
            title="Detail Pembelian"
            description="Data pembelian opsional, tetapi berguna untuk laporan dan audit."
          >
            <FieldGrid>
              <ControlledTextField
                name="purchaseDate"
                label="Tanggal Pembelian"
                control={form.control}
                type="date"
              />
              <ControlledTextField
                name="supplierName"
                label="Supplier/Vendor"
                control={form.control}
              />
              <ControlledTextField
                name="invoiceNumber"
                label="Nomor Invoice"
                control={form.control}
              />
              <ControlledTextField
                name="purchasePrice"
                label="Harga Pembelian"
                control={form.control}
                type="number"
              />
              <ControlledTextField
                name="currency"
                label="Currency"
                control={form.control}
              />
              <ControlledTextField
                name="warrantyStartDate"
                label="Mulai Garansi"
                control={form.control}
                type="date"
              />
              <ControlledTextField
                name="warrantyEndDate"
                label="Akhir Garansi"
                control={form.control}
                type="date"
              />
            </FieldGrid>

            <ControlledTextField
              name="purchaseNotes"
              label="Catatan Pembelian"
              control={form.control}
              multiline
            />
          </Section>

          <Stack
            direction="row"
            spacing={2}
            sx={{
              justifyContent: "flex-end",
            }}
          >
            <Button
              variant="outlined"
              onClick={() => router.back()}
              disabled={isPending}
            >
              Batal
            </Button>

            <Button type="submit" variant="contained" disabled={isPending}>
              {isPending ? "Menyimpan..." : "Simpan Asset"}
            </Button>
          </Stack>
        </Stack>
      </Box>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((current) => ({ ...current, open: false }))}
      >
        <Alert severity={snackbar.severity} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}