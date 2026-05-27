"use client";

import { useMemo } from "react";

import type { BaseDataGridColumn } from "@/components/datagrid/BaseDataGrid";
import { StatusChip } from "@/components/shared/StatusChip";
import { MasterCrudPage } from "@/features/master-data/shared/MasterCrudPage";
import {
  createBranch,
  deactivateBranch,
  getBranches,
  updateBranch,
  type BranchRow,
} from "@/features/master-data/branches/actions";
import { branchSchema, type BranchInput } from "@/features/master-data/branches/schemas";

type BranchesClientProps = {
  initialRows: BranchRow[];
  initialTotal: number;
  canManage?: boolean;
};

const defaultValues: BranchInput = {
  branchCode: "",
  name: "",
  address: "",
  city: "",
  province: "",
  phone: "",
};

export function BranchesClient({
  initialRows,
  initialTotal,
  canManage = true,
}: BranchesClientProps) {
  const columns = useMemo<BaseDataGridColumn<BranchRow>[]>(
    () => [
      { field: "branchCode", headerName: "Kode", minWidth: 100, sortable: true },
      { field: "name", headerName: "Nama Cabang", minWidth: 180, sortable: true },
      { field: "city", headerName: "Kota", minWidth: 140, sortable: true },
      { field: "province", headerName: "Provinsi", minWidth: 140, sortable: true },
      { field: "phone", headerName: "Telepon", minWidth: 140 },
      {
        field: "isActive",
        headerName: "Status",
        minWidth: 120,
        renderCell: (row) => <StatusChip active={row.isActive} />,
      },
    ],
    [],
  );

  return (
    <MasterCrudPage<BranchRow, BranchInput>
      addLabel="Tambah Cabang"
      dialogTitle="Cabang"
      columns={columns}
      fields={[
        { name: "branchCode", label: "Kode Cabang", required: true, disabledOnEdit: true },
        { name: "name", label: "Nama Cabang", required: true },
        { name: "address", label: "Alamat", type: "textarea" },
        { name: "city", label: "Kota" },
        { name: "province", label: "Provinsi" },
        { name: "phone", label: "Telepon", type: "phone" },
      ]}
      schema={branchSchema}
      initialRows={initialRows}
      initialTotal={initialTotal}
      defaultValues={defaultValues}
      initialOrderBy="branchCode"
      canManage={canManage}
      getRowsAction={getBranches}
      createAction={createBranch}
      updateAction={updateBranch}
      deactivateAction={deactivateBranch}
      mapRowToFormValues={(row) => ({
        branchCode: row.branchCode,
        name: row.name,
        address: row.address ?? "",
        city: row.city ?? "",
        province: row.province ?? "",
        phone: row.phone ?? "",
      })}
    />
  );
}