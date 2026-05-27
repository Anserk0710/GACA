"use client";

import { useMemo } from "react";

import Chip from "@mui/material/Chip";

import type { BaseDataGridColumn } from "@/components/datagrid/BaseDataGrid";
import { MasterCrudPage } from "@/features/master-data/shared/MasterCrudPage";
import { createUser, deactivateUser, getUsers, updateUser, type UserRow } from "@/features/users/actions";
import { userSchema, type UserInput } from "@/features/users/schemas";
import type { SelectOption } from "@/types/datagrid";

const roleOptions: SelectOption[] = [
  { value: "SUPER_ADMIN", label: "Super Admin" },
  { value: "ADMIN_GA", label: "Admin GA" },
  { value: "MANAGER", label: "Manager" },
  { value: "PIC_ASSET", label: "PIC Asset" },
  { value: "USER", label: "User" },
  { value: "VIEWER", label: "Viewer" },
];

const statusOptions: SelectOption[] = [
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
  { value: "SUSPENDED", label: "Suspended" },
];

type UsersClientProps = {
  initialRows: UserRow[];
  initialTotal: number;
  canManage?: boolean;
};

const defaultValues: UserInput = {
  name: "",
  email: "",
  password: "",
  role: "USER",
  status: "ACTIVE",
};

function formatDate(value: Date | string | null) {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function RoleChip({ role }: { role: string }) {
  return <Chip label={role} size="small" variant="outlined" />;
}

function UserStatusChip({ status }: { status: string }) {
  if (status === "ACTIVE") return <Chip label="Aktif" color="success" size="small" />;
  if (status === "SUSPENDED") return <Chip label="Suspended" color="warning" size="small" />;
  return <Chip label="Nonaktif" size="small" variant="outlined" />;
}

export function UsersClient({ initialRows, initialTotal, canManage = true }: UsersClientProps) {
  const columns = useMemo<BaseDataGridColumn<UserRow>[]>(
    () => [
      { field: "name", headerName: "Nama", minWidth: 180, sortable: true },
      { field: "email", headerName: "Email", minWidth: 220, sortable: true },
      { field: "role", headerName: "Role", minWidth: 130, sortable: true, renderCell: (row) => <RoleChip role={row.role} /> },
      { field: "status", headerName: "Status", minWidth: 130, sortable: true, renderCell: (row) => <UserStatusChip status={row.status} /> },
      { field: "employeeName", headerName: "Karyawan", minWidth: 200 },
      { field: "lastLoginAt", headerName: "Login Terakhir", minWidth: 180, sortable: true, renderCell: (row) => formatDate(row.lastLoginAt) },
    ],
    [],
  );

  return (
    <MasterCrudPage<UserRow, UserInput>
      addLabel="Tambah User"
      dialogTitle="User"
      columns={columns}
      fields={[
        { name: "name", label: "Nama User", required: true },
        { name: "email", label: "Email", type: "email", required: true },
        { name: "password", label: "Password", type: "password" },
        { name: "role", label: "Role", type: "select", required: true, options: roleOptions },
        { name: "status", label: "Status", type: "select", required: true, options: statusOptions },
      ]}
      schema={userSchema}
      initialRows={initialRows}
      initialTotal={initialTotal}
      defaultValues={defaultValues}
      initialOrderBy="name"
      canManage={canManage}
      getRowsAction={getUsers}
      createAction={createUser}
      updateAction={updateUser}
      deactivateAction={deactivateUser}
      mapRowToFormValues={(row) => ({
        name: row.name,
        email: row.email,
        password: "",
        role: row.role,
        status: row.status,
      })}
    />
  );
}