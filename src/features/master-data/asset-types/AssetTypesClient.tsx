"use client";

import { useMemo } from "react";

import type { BaseDataGridColumn } from "@/components/datagrid/BaseDataGrid";
import { StatusChip } from "@/components/shared/StatusChip";
import { MasterCrudPage } from "../shared/MasterCrudPage";
import { assetTypeSchema, type AssetTypeInput } from "./schemas";
import { createAssetType, deactivateAssetType, getAssetTypes, updateAssetType, type AssetTypeRow } from "@/features/master-data/asset-types/actions";
import type { SelectOption } from "@/types/datagrid";

type AssetTypesClientProps = {
    initialRows: AssetTypeRow[];
    initialTotal: number;
    categoryOptions: SelectOption[];
    canManage?: boolean;
};

const defaultValues: AssetTypeInput = {
    categoryId: "",
    typeCode: "",
    name: "",
    description: "",
};

export function AssetTypesClient({
    initialRows,
    initialTotal,
    categoryOptions,
    canManage = true,
}: AssetTypesClientProps) {
    const columns = useMemo<BaseDataGridColumn<AssetTypeRow>[]>(
        () => [
            {
                field: "categoryCode",
                headerName: "Kategori",
                minWidth: 120,
            },
            {
                field: "typeCode",
                headerName: "Kode Type",
                minWidth: 120,
                sortable: true,
            },
            {
                field: "name",
                headerName: "Nama Type",
                minWidth: 220,
                sortable: true,
            },
            {
                field: "description",
                headerName: "Deskripsi",
                minWidth: 260,
            },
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
        <MasterCrudPage<AssetTypeRow, AssetTypeInput>
            addLabel="Tambah Type Asset"
            dialogTitle="Type Asset"
            columns={columns}
            fields={[
                {
                name: "categoryId",
                label: "Kategori Asset",
                type: "autocomplete",
                required: true,
                options: categoryOptions,
                },
                {
                name: "typeCode",
                label: "Kode Type",
                required: true,
                disabledOnEdit: true,
                },
                {
                name: "name",
                label: "Nama Type",
                required: true,
                },
                {
                name: "description",
                label: "Deskripsi",
                type: "textarea",
                },
            ]}
            schema={assetTypeSchema}
            initialRows={initialRows}
            initialTotal={initialTotal}
            defaultValues={defaultValues}
            initialOrderBy="typeCode"
            canManage={canManage}
            getRowsAction={getAssetTypes}
            createAction={createAssetType}
            updateAction={updateAssetType}
            deactivateAction={deactivateAssetType}
            mapRowToFormValues={(row) => ({
                categoryId: row.categoryId,
                typeCode: row.typeCode,
                name: row.name,
                description: row.description ?? "",
            })}
        />
    )
}