"use client";

import { useMemo } from "react";

import { StatusChip } from "@/components/shared/StatusChip";
import type { BaseDataGridColumn } from "@/components/datagrid/BaseDataGrid";
import { MasterCrudPage } from "@/features/master-data/shared/MasterCrudPage";
import {
  createLocation,
  deactivateLocation,
  getLocations,
  updateLocation,
  type LocationRow,
} from "@/features/master-data/locations/actions";
import {
  locationSchema,
  type LocationInput,
} from "@/features/master-data/locations/schemas";
import type { SelectOption } from "@/types/datagrid";

type LocationsClientProps = {
  initialRows: LocationRow[];
  initialTotal: number;
  branchOptions: SelectOption[];
  canManage?: boolean;
};

const defaultValues: LocationInput = {
  branchId: "",
  locationCode: "",
  name: "",
  floor: "",
  room: "",
  description: "",
};

export function LocationsClient({
  initialRows,
  initialTotal,
  branchOptions,
  canManage = true,
}: LocationsClientProps) {
  const columns = useMemo<BaseDataGridColumn<LocationRow>[]>(
    () => [
      { field: "branchCode", headerName: "Cabang", minWidth: 100, sortable: true },
      { field: "locationCode", headerName: "Kode", minWidth: 120, sortable: true },
      { field: "name", headerName: "Nama Lokasi", minWidth: 200, sortable: true },
      { field: "floor", headerName: "Lantai", minWidth: 100 },
      { field: "room", headerName: "Ruangan", minWidth: 120 },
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
    <MasterCrudPage<LocationRow, LocationInput>
      addLabel="Tambah Lokasi"
      dialogTitle="Lokasi"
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
          name: "locationCode",
          label: "Kode Lokasi",
          required: true,
          disabledOnEdit: true,
        },
        { name: "name", label: "Nama Lokasi", required: true },
        { name: "floor", label: "Lantai" },
        { name: "room", label: "Ruangan" },
        { name: "description", label: "Deskripsi", type: "textarea" },
      ]}
      schema={locationSchema}
      initialRows={initialRows}
      initialTotal={initialTotal}
      canManage={canManage}
      defaultValues={defaultValues}
      initialOrderBy="locationCode"
      getRowsAction={getLocations}
      createAction={createLocation}
      updateAction={updateLocation}
      deactivateAction={deactivateLocation}
      mapRowToFormValues={(row) => ({
        branchId: row.branchId,
        locationCode: row.locationCode,
        name: row.name,
        floor: row.floor ?? "",
        room: row.room ?? "",
        description: row.description ?? "",
      })}
    />
  );
}