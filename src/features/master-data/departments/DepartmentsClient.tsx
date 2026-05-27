"use client";

import { useMemo } from "react";

import { StatusChip } from "@/components/shared/StatusChip";
import type { BaseDataGridColumn } from "@/components/datagrid/BaseDataGrid";
import { MasterCrudPage } from "@/features/master-data/shared/MasterCrudPage";
import { createDepartment, deactivateDepartment, getDepartments, updateDepartment, type DepartmentRow } from "@/features/master-data/departments/actions";
import { departmentSchema, type DepartmentInput } from "@/features/master-data/departments/schemas";
import type { SelectOption } from "@/types/datagrid";

type DepartmentsClientProps = {
    initialRows: DepartmentRow[];
    initialTotal: number;
    branchOptions: SelectOption[];
    canManage?: boolean;
};

const defaultValues: DepartmentInput = {
    branchId: "",
    departmentCode: "",
    name: "",
    description: "",
};

export function DepartmentsClient({
    initialRows,
    initialTotal,
    branchOptions,
    canManage = true,
}: DepartmentsClientProps) {
    const columns = useMemo<BaseDataGridColumn<DepartmentRow>[]>(
        () => [
            { field: "branchCode", headerName: "Cabang", minWidth: 100, sortable: true },
            { field: "departmentCode", headerName: "Kode Departemen", minWidth: 120, sortable: true },
            { field: "name", headerName: "Nama Departemen", minWidth: 200, sortable: true },
            { field: "description", headerName: "Deskripsi", minWidth: 220, sortable: true },
            { field: "isActive", headerName: "Status", minWidth: 120, renderCell: (row) => <StatusChip active={row.isActive} /> },
        ],
        [],
    );

    return (
        <MasterCrudPage<DepartmentRow, DepartmentInput>
      addLabel="Tambah Department"
      dialogTitle="Department"
      columns={columns}
      fields={[
        {
          name: "branchId",
          label: "Cabang",
          type: "autocomplete",
          required: true,
          options: branchOptions,
        },
        {
          name: "departmentCode",
          label: "Kode Department",
          required: true,
          disabledOnEdit: true,
        },
        { name: "name", label: "Nama Department", required: true },
        { name: "description", label: "Deskripsi", type: "textarea" },
      ]}
      schema={departmentSchema}
      initialRows={initialRows}
      initialTotal={initialTotal}
      defaultValues={defaultValues}
      canManage={canManage}
      initialOrderBy="departmentCode"
      getRowsAction={getDepartments}
      createAction={createDepartment}
      updateAction={updateDepartment}
      deactivateAction={deactivateDepartment}
      mapRowToFormValues={(row) => ({
        branchId: row.branchId,
        departmentCode: row.departmentCode,
        name: row.name,
        description: row.description ?? "",
      })}
    />
    );
}
