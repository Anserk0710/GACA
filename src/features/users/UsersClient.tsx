"use client";
import { Tag } from "antd";

import { useMemo } from "react";

import type { BaseDataGridColumn } from "@/components/datagrid/BaseDataGrid";
import { MasterCrudPage } from "@/features/master-data/shared/MasterCrudPage";
import {
  createUser,
  deactivateUser,
  getUsers,
  updateUser,
  type UserRow,
} from "@/features/users/actions";
import { userSchema, type UserInput } from "@/features/users/schemas";
import type { SelectOption } from "@/types/datagrid";

const roleOptions: SelectOption[] = [
  { value: "SUPER_ADMIN", label: "Super Admin" },
  { value: "ADMIN_GA", label: "Admin GA" },
  { value: "MANAGER", label: "Manager" },
  { value: "PIC_ASSET", label: "PIC aset" },
  { value: "USER", label: "Pengguna" },
  { value: "VIEWER", label: "Pembaca" },
];

const statusOptions: SelectOption[] = [
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
  { value: "SUSPENDED", label: "Ditangguhkan" },
];

type UsersClientProps = {
  currentUserId: string;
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
  return (
    <Tag>
      {roleOptions.find((option) => option.value === role)?.label ?? role}
    </Tag>
  );
}

function UserStatusChip({ status }: { status: string }) {
  if (status === "ACTIVE") return <Tag color="success">Aktif</Tag>;
  if (status === "SUSPENDED") return <Tag color="warning">Ditangguhkan</Tag>;
  return <Tag>Nonaktif</Tag>;
}

export function UsersClient({
  currentUserId,
  initialRows,
  initialTotal,
  canManage = true,
}: UsersClientProps) {
  const columns = useMemo<BaseDataGridColumn<UserRow>[]>(
    () => [
      { field: "name", headerName: "Nama", minWidth: 180, sortable: true },
      { field: "email", headerName: "Email", minWidth: 220, sortable: true },
      {
        field: "role",
        headerName: "Peran",
        minWidth: 130,
        sortable: true,
        renderCell: (row) => <RoleChip role={row.role} />,
      },
      {
        field: "status",
        headerName: "Status",
        minWidth: 130,
        sortable: true,
        renderCell: (row) => <UserStatusChip status={row.status} />,
      },
      { field: "employeeName", headerName: "Karyawan", minWidth: 200 },
      {
        field: "lastLoginAt",
        headerName: "Terakhir masuk",
        minWidth: 180,
        sortable: true,
        renderCell: (row) => formatDate(row.lastLoginAt),
      },
    ],
    [],
  );

  return (
    <MasterCrudPage<UserRow, UserInput>
      protectedRowId={currentUserId}
      addLabel="Tambah pengguna"
      dialogTitle="Pengguna"
      columns={columns}
      fields={[
        { name: "name", label: "Nama pengguna", required: true },
        { name: "email", label: "Email", type: "email", required: true },
        { name: "password", label: "Kata sandi", type: "password" },
        {
          name: "role",
          label: "Peran",
          type: "select",
          required: true,
          disabledOnEdit: "protected",
          options: roleOptions,
        },
        {
          name: "status",
          label: "Status",
          type: "select",
          required: true,
          disabledOnEdit: "protected",
          options: statusOptions,
        },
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
