"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Controller,
  useForm,
  type DefaultValues,
  type FieldValues,
  type Path,
  type Resolver,
} from "react-hook-form";
import type { z } from "zod";

import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";

import { BaseDataGrid, type BaseDataGridColumn } from "@/components/datagrid/BaseDataGrid";
import { DataGridToolbar } from "@/components/datagrid/DataGridToolbar";
import { RowActionMenu } from "@/components/datagrid/RowActionMenu";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import type {
  DataGridQuery,
  DataGridResult,
  SelectOption,
  SortDirection,
} from "@/types/datagrid";
import type { ActionResult } from "@/types/action-result";

type FieldType = "text" | "email" | "password" | "phone" | "textarea" | "select" | "autocomplete";

export type CrudFormField<FormValues extends FieldValues = FieldValues> = {
  name: Path<FormValues>;
  label: string;
  type?: FieldType;
  required?: boolean;
  options?: SelectOption[];
  disabledOnEdit?: boolean;
};

type MasterCrudPageProps<Row extends { id: string }, FormValues extends FieldValues> = {
  addLabel: string;
  dialogTitle: string;
  columns: BaseDataGridColumn<Row>[];
  fields: CrudFormField<FormValues>[];

  /**
   * Zod schema input harus sesuai FormValues.
   * Output boleh berbeda karena beberapa schema memakai transform string kosong -> null.
   */
  schema: z.ZodTypeAny;

  initialRows: Row[];
  initialTotal: number;
  defaultValues: DefaultValues<FormValues>;
  initialOrderBy: string;
  canManage?: boolean;
  getRowsAction: (query: DataGridQuery) => Promise<DataGridResult<Row>>;
  createAction: (values: FormValues) => Promise<ActionResult>;
  updateAction: (id: string, values: FormValues) => Promise<ActionResult>;
  deactivateAction: (id: string) => Promise<ActionResult>;
  mapRowToFormValues: (row: Row) => FormValues;
};

export function MasterCrudPage<Row extends { id: string }, FormValues extends FieldValues>({
  addLabel,
  dialogTitle,
  columns,
  fields,
  schema,
  initialRows,
  initialTotal,
  defaultValues,
  initialOrderBy,
  canManage = true,
  getRowsAction,
  createAction,
  updateAction,
  deactivateAction,
  mapRowToFormValues,
}: MasterCrudPageProps<Row, FormValues>) {
  const [rows, setRows] = useState(initialRows);
  const [rowCount, setRowCount] = useState(initialTotal);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [orderBy, setOrderBy] = useState(initialOrderBy);
  const [order, setOrder] = useState<SortDirection>("asc");
  const [error, setError] = useState("");
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    severity: "success" | "error";
    message: string;
  }>({
    open: false,
    severity: "success",
    message: "",
  });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editedRow, setEditedRow] = useState<Row | null>(null);
  const [rowToDeactivate, setRowToDeactivate] = useState<Row | null>(null);
  const [isPending, startTransition] = useTransition();

  const resolver = zodResolver(schema as never) as unknown as Resolver<FormValues>;

  const form = useForm<FormValues>({
    resolver,
    defaultValues,
  });

  function showSuccess(message: string) {
    setSnackbar({ open: true, severity: "success", message });
  }

  function showError(message: string) {
    setSnackbar({ open: true, severity: "error", message });
  }

  const refreshRows = useCallback(() => {
    startTransition(() => {
      void (async () => {
        try {
          setError("");

          const result = await getRowsAction({
            page,
            pageSize,
            search,
            orderBy,
            order,
          });

          setRows(result.rows);
          setRowCount(result.total);
        } catch {
          setError("Gagal memuat data.");
        }
      })();
    });
  }, [getRowsAction, order, orderBy, page, pageSize, search]);

  useEffect(() => {
    refreshRows();
  }, [refreshRows]);

  function openCreateDialog() {
    if (!canManage) return;

    setEditedRow(null);
    form.reset(defaultValues);
    setDialogOpen(true);
  }

  function openEditDialog(row: Row) {
    if (!canManage) return;

    setEditedRow(row);
    form.reset(mapRowToFormValues(row) as DefaultValues<FormValues>);
    setDialogOpen(true);
  }

  function closeDialog() {
    if (isPending) return;

    setDialogOpen(false);
    setEditedRow(null);
    form.reset(defaultValues);
  }

  function handleSortChange(field: string) {
    if (orderBy === field) {
      setOrder((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }

    setOrderBy(field);
    setOrder("asc");
  }

  async function onSubmit(values: FormValues) {
    if (!canManage) return;

    startTransition(() => {
      void (async () => {
        const result = editedRow
          ? await updateAction(editedRow.id, values)
          : await createAction(values);

        if (!result.success) {
          showError(result.message);
          return;
        }

        showSuccess(result.message);
        setDialogOpen(false);
        setEditedRow(null);
        form.reset(defaultValues);
        refreshRows();
      })();
    });
  }

  function handleDeactivate() {
    if (!rowToDeactivate || !canManage) return;

    startTransition(() => {
      void (async () => {
        const result = await deactivateAction(rowToDeactivate.id);

        if (!result.success) {
          showError(result.message);
          return;
        }

        showSuccess(result.message);
        setRowToDeactivate(null);
        refreshRows();
      })();
    });
  }

  const finalColumns = useMemo<BaseDataGridColumn<Row>[]>(() => {
    if (!canManage) return columns;

    return [
      ...columns,
      {
        field: "actions",
        headerName: "Aksi",
        minWidth: 80,
        align: "center",
        renderCell: (row: Row) => (
          <RowActionMenu
            row={row}
            onEdit={openEditDialog}
            onDeactivate={setRowToDeactivate}
          />
        ),
      },
    ];
    // openEditDialog sengaja tidak dimasukkan supaya column identity stabil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canManage, columns]);

  return (
    <Stack spacing={2}>
      <Box>
        <DataGridToolbar
          search={search}
          addLabel={addLabel}
          canAdd={canManage}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(0);
          }}
          onAddClick={openCreateDialog}
        />

        <BaseDataGrid
          columns={finalColumns}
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
            setPage(0);
          }}
        />
      </Box>

      <Dialog open={dialogOpen} onClose={closeDialog} fullWidth maxWidth="sm">
        <DialogTitle>{editedRow ? `Edit ${dialogTitle}` : `Tambah ${dialogTitle}`}</DialogTitle>

        <Box component="form" onSubmit={form.handleSubmit(onSubmit)}>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              {fields.map((field) => {
                const type = field.type ?? "text";
                const disabled = Boolean(editedRow && field.disabledOnEdit) || isPending;

                if (type === "autocomplete") {
                  return (
                    <Controller
                      key={field.name}
                      name={field.name}
                      control={form.control}
                      render={({ field: controllerField, fieldState }) => {
                        const selectedOption =
                          field.options?.find((option) => option.value === controllerField.value) ??
                          null;

                        return (
                          <Autocomplete<SelectOption, false, false, false>
                            options={field.options ?? []}
                            value={selectedOption}
                            disabled={disabled}
                            isOptionEqualToValue={(option, value) => option.value === value.value}
                            onChange={(_, value) => {
                              controllerField.onChange(value?.value ?? "");
                            }}
                            getOptionLabel={(option) => option.label}
                            renderInput={(params) => (
                              <TextField
                                {...params}
                                label={field.label}
                                required={field.required}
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

                if (type === "select") {
                  return (
                    <Controller
                      key={field.name}
                      name={field.name}
                      control={form.control}
                      render={({ field: controllerField, fieldState }) => (
                        <TextField
                          {...controllerField}
                          select
                          label={field.label}
                          required={field.required}
                          disabled={disabled}
                          error={Boolean(fieldState.error)}
                          helperText={fieldState.error?.message}
                        >
                          {(field.options ?? []).map((option) => (
                            <MenuItem key={option.value} value={option.value}>
                              {option.label}
                            </MenuItem>
                          ))}
                        </TextField>
                      )}
                    />
                  );
                }

                const inputType =
                  type === "password" ? "password" : type === "email" ? "email" : type === "phone" ? "tel" : "text";

                return (
                  <Controller
                    key={field.name}
                    name={field.name}
                    control={form.control}
                    render={({ field: controllerField, fieldState }) => (
                      <TextField
                        {...controllerField}
                        value={controllerField.value ?? ""}
                        onChange={(event) => {
                          if (type === "phone") {
                            const sanitized = event.target.value.replace(/[^\d+]/g, "");

                            const normalized =
                              sanitized.startsWith("+")
                                ? `+${sanitized.slice(1).replace(/\+/g, "")}`
                                : sanitized.replace(/\+/g, "");
                            controllerField.onChange(normalized);
                            return;
                          }
                          controllerField.onChange(event.target.value);
                        }}
                        type={inputType}
                        label={field.label}
                        required={field.required}
                        disabled={disabled}
                        multiline={type === "textarea"}
                        minRows={type === "textarea" ? 3 : undefined}
                        error={Boolean(fieldState.error)}
                        helperText={fieldState.error?.message}
                        slotProps={
                          type === "phone"
                            ? {
                              htmlInput: {
                                inputMode: "tel",
                                pattern: "\\+?[0-9]*",
                              },
                            }
                          : undefined
                        }
                      />
                    )}
                  />
                );
              })}
            </Stack>
          </DialogContent>

          <DialogActions>
            <Button onClick={closeDialog} disabled={isPending}>
              Batal
            </Button>

            <Button type="submit" variant="contained" disabled={isPending}>
              {isPending ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <ConfirmDialog
        open={Boolean(rowToDeactivate)}
        title="Nonaktifkan data?"
        description="Data tidak akan dihapus permanen, tetapi statusnya menjadi nonaktif."
        confirmText="Nonaktifkan"
        loading={isPending}
        onClose={() => setRowToDeactivate(null)}
        onConfirm={handleDeactivate}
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