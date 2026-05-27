"use client";

import { useMemo } from "react";

import type { BaseDataGridColumn } from "@/components/datagrid/BaseDataGrid";
import { StatusChip } from "@/components/shared/StatusChip";
import { MasterCrudPage } from "@/features/master-data/shared/MasterCrudPage";
import { assetCategorySchema, type AssetCategoryInput } from "@/features/master-data/asset-categories/schemas";
import { createAssetCategory, deactivateAssetCategory, getAssetCategories, updateAssetCategory, type AssetCategoryRow } from "@/features/master-data/asset-categories/actions";

type AssetCategoriesClientProps = {
    initialRows: AssetCategoryRow[];
    initialTotal: number;
    canManage?: boolean;
};

const defaultValues: AssetCategoryInput = {
    categoryCode: "",
    name: "",
    description: "",
};

export function AssetCategoriesClient({
    initialRows,
    initialTotal,
    canManage = true,
}: AssetCategoriesClientProps) {
    const columns = useMemo<BaseDataGridColumn<AssetCategoryRow>[]>(
        () => [
            {
                field: "categoryCode",
                headerName: "Kode",
                minWidth: 120,
                sortable: true,
            },
            {
                field: "name",
                headerName: "Nama Kategori",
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
        <MasterCrudPage<AssetCategoryRow, AssetCategoryInput>
            addLabel="Tambah Kategori"
            dialogTitle="Kategori Asset"
            columns={columns}
            fields={[
                {
                name: "categoryCode",
                label: "Kode Kategori",
                required: true,
                disabledOnEdit: true,
                },
                {
                name: "name",
                label: "Nama Kategori",
                required: true,
                },
                {
                name: "description",
                label: "Deskripsi",
                type: "textarea",
                },
            ]}
            schema={assetCategorySchema}
            initialRows={initialRows}
            initialTotal={initialTotal}
            defaultValues={defaultValues}
            initialOrderBy="categoryCode"
            canManage={canManage}
            getRowsAction={getAssetCategories}
            createAction={createAssetCategory}
            updateAction={updateAssetCategory}
            deactivateAction={deactivateAssetCategory}
            mapRowToFormValues={(row) => ({
                categoryCode: row.categoryCode,
                name: row.name,
                description: row.description ?? "",
            })}
        />
    )
}