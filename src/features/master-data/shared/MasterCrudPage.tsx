"use client";
import { App, Input, Modal, Select } from "antd";
import { Field } from "@/components/form/Field";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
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

import {
  BaseDataGrid,
  type BaseDataGridColumn,
} from "@/components/datagrid/BaseDataGrid";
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

type FieldType =
  | "text"
  | "email"
  | "password"
  | "phone"
  | "textarea"
  | "select"
  | "autocomplete";

export type CrudFormField<FormValues extends FieldValues = FieldValues> = {
  name: Path<FormValues>;
  label: string;
  type?: FieldType;
  required?: boolean;
  options?: SelectOption[];
  disabledOnEdit?: boolean | "protected";
};

type MasterCrudPageProps<
  Row extends { id: string },
  FormValues extends FieldValues,
> = {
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
  protectedRowId?: string;
  canManage?: boolean;
  getRowsAction: (query: DataGridQuery) => Promise<DataGridResult<Row>>;
  createAction: (values: FormValues) => Promise<ActionResult>;
  updateAction: (id: string, values: FormValues) => Promise<ActionResult>;
  deactivateAction: (id: string) => Promise<ActionResult>;
  mapRowToFormValues: (row: Row) => FormValues;
};

export function MasterCrudPage<
  Row extends { id: string },
  FormValues extends FieldValues,
>({
  addLabel,
  dialogTitle,
  columns,
  fields,
  schema,
  initialRows,
  initialTotal,
  defaultValues,
  initialOrderBy,
  protectedRowId,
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
  const { message } = App.useApp();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editedRow, setEditedRow] = useState<Row | null>(null);
  const [rowToDeactivate, setRowToDeactivate] = useState<Row | null>(null);
  const [isPending, startTransition] = useTransition();

  const resolver = zodResolver(
    schema as never,
  ) as unknown as Resolver<FormValues>;

  const form = useForm<FormValues>({
    resolver,
    defaultValues,
  });

  const refreshRows = useCallback(() => {
    startTransition(async () => {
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

    startTransition(async () => {
      const result = editedRow
        ? await updateAction(editedRow.id, values)
        : await createAction(values);

      if (!result.success) {
        message.error(result.message);
        return;
      }

      message.success(result.message);
      setDialogOpen(false);
      setEditedRow(null);
      form.reset(defaultValues);
      refreshRows();
    });
  }

  function handleDeactivate() {
    if (!rowToDeactivate || !canManage) return;

    startTransition(async () => {
      const result = await deactivateAction(rowToDeactivate.id);

      if (!result.success) {
        message.error(result.message);
        return;
      }

      message.success(result.message);
      setRowToDeactivate(null);
      refreshRows();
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
            onDeactivate={row.id === protectedRowId ? undefined : setRowToDeactivate}
          />
        ),
      },
    ];
    // openEditDialog sengaja tidak dimasukkan supaya column identity stabil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canManage, columns, protectedRowId]);

  return (
    <div className="panel">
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
      <Modal
        title={(editedRow ? "Edit " : "Tambah ") + dialogTitle}
        open={dialogOpen}
        onCancel={closeDialog}
        confirmLoading={isPending}
        okText="Simpan"
        cancelText="Batal"
        okButtonProps={{ htmlType: "submit", form: "master-form" }}
        cancelButtonProps={{ disabled: isPending }}
      >
        <form
          className="stack"
          id="master-form"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          {fields.map(
            ({ name, label, required, type, options, disabledOnEdit }) => (
              <Controller
                key={name}
                name={name}
                control={form.control}
                render={({ field, fieldState: { error } }) => {
                  const props = {
                    ...field,
                    id: name,
                    value: field.value ?? "",
                    disabled: isPending || !!(editedRow && (
                      disabledOnEdit === true ||
                      (disabledOnEdit === "protected" && editedRow.id === protectedRowId)
                    )),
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
                      {type === "select" || type === "autocomplete" ? (
                        <Select
                          {...props}
                          showSearch={
                            type === "autocomplete"
                              ? { optionFilterProp: "label" }
                              : false
                          }
                          allowClear={type === "autocomplete"}
                          value={field.value || undefined}
                          placeholder="Pilih"
                          options={options}
                          onChange={(value) => field.onChange(value ?? "")}
                        />
                      ) : type === "textarea" ? (
                        <Input.TextArea {...props} rows={3} />
                      ) : type === "password" ? (
                        <Input.Password
                          {...props}
                          autoComplete="new-password"
                        />
                      ) : (
                        <Input
                          {...props}
                          type={type === "phone" ? "tel" : (type ?? "text")}
                          onChange={(e) => {
                            const value = e.target.value;
                            field.onChange(
                              type === "phone"
                                ? value
                                    .replace(/[^\d+]/g, "")
                                    .replace(/(?!^)\+/g, "")
                                : value,
                            );
                          }}
                        />
                      )}
                    </Field>
                  );
                }}
              />
            ),
          )}
        </form>
      </Modal>
      <ConfirmDialog
        open={Boolean(rowToDeactivate)}
        title="Nonaktifkan data?"
        description="Data tidak akan dihapus permanen, tetapi statusnya menjadi nonaktif."
        confirmText="Nonaktifkan"
        loading={isPending}
        onClose={() => setRowToDeactivate(null)}
        onConfirm={handleDeactivate}
      />
    </div>
  );
}
