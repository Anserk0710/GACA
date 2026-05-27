"use client";

import { useMemo } from "react";

import type { BaseDataGridColumn } from "@/components/datagrid/BaseDataGrid";
import { StatusChip } from "@/components/shared/StatusChip";
import { MasterCrudPage } from "@/features/master-data/shared/MasterCrudPage";
import {
  createEmployee,
  deactivateEmployee,
  getEmployees,
  updateEmployee,
  type EmployeeRow,
} from "@/features/master-data/employees/actions";
import { employeeSchema, type EmployeeInput } from "@/features/master-data/employees/schemas";
import type { SelectOption } from "@/types/datagrid";

type EmployeesClientProps = {
  initialRows: EmployeeRow[];
  initialTotal: number;
  branchOptions: SelectOption[];
  departmentOptions: SelectOption[];
  locationOptions: SelectOption[];
  userOptions: SelectOption[];
  canManage?: boolean;
};

const defaultValues: EmployeeInput = {
  employeeNumber: "",
  name: "",
  email: "",
  phone: "",
  jobTitle: "",
  branchId: "",
  departmentId: "",
  locationId: "",
  userId: "",
};

export function EmployeesClient({
  initialRows,
  initialTotal,
  branchOptions,
  departmentOptions,
  locationOptions,
  userOptions,
  canManage = true,
}: EmployeesClientProps) {
  const columns = useMemo<BaseDataGridColumn<EmployeeRow>[]>(
    () => [
      { field: "employeeNumber", headerName: "No. Karyawan", minWidth: 140, sortable: true },
      { field: "name", headerName: "Nama", minWidth: 200, sortable: true },
      { field: "branchCode", headerName: "Cabang", minWidth: 100 },
      { field: "departmentCode", headerName: "Departemen", minWidth: 130 },
      { field: "locationCode", headerName: "Lokasi", minWidth: 120 },
      { field: "jobTitle", headerName: "Jabatan", minWidth: 160, sortable: true },
      { field: "email", headerName: "Email", minWidth: 220, sortable: true },
      { field: "phone", headerName: "Telepon", minWidth: 140 },
      { field: "isActive", headerName: "Status", minWidth: 120, renderCell: (row) => <StatusChip active={row.isActive} /> },
    ],
    [],
  );

  return (
    <MasterCrudPage<EmployeeRow, EmployeeInput>
      addLabel="Tambah Karyawan/PIC"
      dialogTitle="Karyawan/PIC"
      columns={columns}
      fields={[
        { name: "employeeNumber", label: "Nomor Karyawan" },
        { name: "name", label: "Nama Karyawan", required: true },
        { name: "email", label: "Email", type: "email" },
        { name: "phone", label: "Telepon" },
        { name: "jobTitle", label: "Jabatan" },
        { name: "branchId", label: "Cabang", type: "autocomplete", required: true, options: branchOptions },
        { name: "departmentId", label: "Departemen", type: "autocomplete", options: departmentOptions },
        { name: "locationId", label: "Lokasi", type: "autocomplete", options: locationOptions },
        { name: "userId", label: "Link User Login", type: "autocomplete", options: userOptions },
      ]}
      schema={employeeSchema}
      initialRows={initialRows}
      initialTotal={initialTotal}
      defaultValues={defaultValues}
      initialOrderBy="name"
      canManage={canManage}
      getRowsAction={getEmployees}
      createAction={createEmployee}
      updateAction={updateEmployee}
      deactivateAction={deactivateEmployee}
      mapRowToFormValues={(row) => ({
        employeeNumber: row.employeeNumber ?? "",
        name: row.name,
        email: row.email ?? "",
        phone: row.phone ?? "",
        jobTitle: row.jobTitle ?? "",
        branchId: row.branchId,
        departmentId: row.departmentId ?? "",
        locationId: row.locationId ?? "",
        userId: row.userId ?? "",
      })}
    />
  );
}