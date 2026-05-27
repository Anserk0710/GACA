"use client";

import { useMemo, useState, useTransition } from "react";
import { Controller, useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";

import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { createTransferRequest } from "@/features/transfers/actions";
import type {
  TransferFormOptions,
  TransferSelectOption,
} from "@/features/transfers/options/actions";
import {
  createTransferSchema,
  type CreateTransferInput,
} from "@/features/transfers/schemas";
import type { SelectOption } from "@/types/datagrid";

type TransferFormProps = {
  options: TransferFormOptions;
};

const defaultValues: CreateTransferInput = {
  assetId: "",
  toBranchId: "",
  toDepartmentId: "",
  toLocationId: "",
  toPicEmployeeId: "",
  reason: "",
};

function findOption<T extends { value: string }>(options: T[], value: unknown) {
  if (typeof value !== "string") return null;

  return options.find((option) => option.value === value) ?? null;
}

export function TransferForm({ options }: TransferFormProps) {
  const router = useRouter();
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

  const form = useForm<CreateTransferInput>({
    resolver: zodResolver(createTransferSchema) as unknown as Resolver<CreateTransferInput>,
    defaultValues,
  });

  const watchedAssetId = useWatch({
    control: form.control,
    name: "assetId",
  });

  const watchedBranchId = useWatch({
    control: form.control,
    name: "toBranchId",
  });

  const selectedAsset = useMemo(
    () => options.assets.find((asset) => asset.value === watchedAssetId) ?? null,
    [options.assets, watchedAssetId],
  );

  const filteredDepartments = useMemo(() => {
    if (!watchedBranchId) return options.departments;

    return options.departments.filter(
      (option) => option.branchId === watchedBranchId,
    );
  }, [options.departments, watchedBranchId]);

  const filteredLocations = useMemo(() => {
    if (!watchedBranchId) return options.locations;

    return options.locations.filter((option) => option.branchId === watchedBranchId);
  }, [options.locations, watchedBranchId]);

  const filteredEmployees = useMemo(() => {
    if (!watchedBranchId) return options.employees;

    return options.employees.filter((option) => option.branchId === watchedBranchId);
  }, [options.employees, watchedBranchId]);

  function showError(message: string) {
    setSnackbar({ open: true, severity: "error", message });
  }

  function renderAutocomplete(
    name: keyof CreateTransferInput,
    label: string,
    fieldOptions: Array<TransferSelectOption | SelectOption>,
    required = false,
    onChangeExtra?: () => void,
  ) {
    return (
      <Controller
        name={name}
        control={form.control}
        render={({ field, fieldState }) => (
          <Autocomplete
            options={fieldOptions}
            value={findOption(fieldOptions, field.value)}
            isOptionEqualToValue={(option, value) => option.value === value.value}
            getOptionLabel={(option) => option.label}
            onChange={(_, value) => {
              field.onChange(value?.value ?? "");
              onChangeExtra?.();
            }}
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
        )}
      />
    );
  }

  function onInvalid() {
    showError("Mohon lengkapi field yang wajib diisi sebelum submit transfer.");
  }

  function onSubmit(values: CreateTransferInput) {
    startTransition(() => {
      void (async () => {
        try {
          const result = await createTransferRequest(values);

          if (!result.success) {
            showError(result.message);
            return;
          }

          router.push(`/transfers/${result.data.id}`);
          router.refresh();
        } catch {
          showError(
            "Request transfer gagal diproses. Pastikan server action createTransferRequest tersedia.",
          );
        }
      })();
    });
  }

  return (
    <>
      {options.assets.length === 0 ? (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Tidak ada asset dengan status AVAILABLE atau IN_USE yang dapat
          ditransfer.
        </Alert>
      ) : null}

      <Box component="form" onSubmit={form.handleSubmit(onSubmit, onInvalid)}>
        <Stack spacing={3}>
          <Card variant="outlined" sx={{ borderRadius: 3 }}>
            <CardContent>
              <Stack spacing={2}>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  Asset yang Ditransfer
                </Typography>

                <Controller
                  name="assetId"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Autocomplete
                      options={options.assets}
                      value={findOption(options.assets, field.value)}
                      isOptionEqualToValue={(option, value) =>
                        option.value === value.value
                      }
                      getOptionLabel={(option) => option.label}
                      onChange={(_, value) => field.onChange(value?.value ?? "")}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Asset"
                          required
                          error={Boolean(fieldState.error)}
                          helperText={fieldState.error?.message}
                        />
                      )}
                    />
                  )}
                />

                {selectedAsset ? (
                  <Alert severity="info">
                    <strong>{selectedAsset.assetCode}</strong> -{" "}
                    {selectedAsset.assetName}
                    <br />
                    Status: {selectedAsset.status} | Kondisi:{" "}
                    {selectedAsset.condition}
                    <br />
                    Cabang saat ini: {selectedAsset.currentBranchName}
                    <br />
                    Department saat ini:{" "}
                    {selectedAsset.currentDepartmentName ?? "-"}
                    <br />
                    Lokasi saat ini: {selectedAsset.currentLocationName ?? "-"}
                    <br />
                    PIC saat ini: {selectedAsset.currentPicName ?? "-"}
                  </Alert>
                ) : null}
              </Stack>
            </CardContent>
          </Card>

          <Card variant="outlined" sx={{ borderRadius: 3 }}>
            <CardContent>
              <Stack spacing={2}>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  Tujuan Transfer
                </Typography>

                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "1fr",
                      md: "repeat(2, minmax(0, 1fr))",
                    },
                    gap: 2,
                  }}
                >
                  {renderAutocomplete(
                    "toBranchId",
                    "Cabang Tujuan",
                    options.branches,
                    true,
                    () => {
                      form.setValue("toDepartmentId", "");
                      form.setValue("toLocationId", "");
                      form.setValue("toPicEmployeeId", "");
                    },
                  )}

                  {renderAutocomplete(
                    "toDepartmentId",
                    "Department Tujuan",
                    filteredDepartments,
                  )}

                  {renderAutocomplete(
                    "toLocationId",
                    "Lokasi Tujuan",
                    filteredLocations,
                  )}

                  {renderAutocomplete(
                    "toPicEmployeeId",
                    "PIC Tujuan",
                    filteredEmployees,
                  )}
                </Box>

                <Controller
                  name="reason"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <TextField
                      {...field}
                      value={field.value ?? ""}
                      label="Alasan Transfer"
                      required
                      multiline
                      minRows={4}
                      error={Boolean(fieldState.error)}
                      helperText={fieldState.error?.message}
                    />
                  )}
                />
              </Stack>
            </CardContent>
          </Card>

          <Stack direction="row" spacing={2} sx={{ justifyContent: "flex-end" }}>
            <Button
              type="button"
              variant="outlined"
              onClick={() => router.push("/transfers")}
              disabled={isPending}
            >
              Batal
            </Button>

            <Button type="submit" variant="contained" disabled={isPending}>
              {isPending ? "Mengirim..." : "Submit Request Transfer"}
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