export type SortDirection = "asc" | "desc";

export type DataGridQuery = {
    page: number;
    pageSize: number;
    search?: string;
    orderBy?: string;
    order?: SortDirection;
};

export type DataGridResult<Row> = {
    rows: Row[];
    total: number;
};

export type SelectOption = {
    label: string;
    value: string;
};