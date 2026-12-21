"use client";
import { Alert, Empty, Grid, Pagination, Table } from "antd";
import { CaretUpIcon } from "@phosphor-icons/react/dist/csr/CaretUp";
import { CaretDownIcon } from "@phosphor-icons/react/dist/csr/CaretDown";
import { ArrowsDownUpIcon } from "@phosphor-icons/react/dist/csr/ArrowsDownUp";

import type { ReactNode } from "react";

import type { SortDirection } from "@/types/datagrid";

export type BaseDataGridColumn<T> = {
  field: keyof T | string;
  headerName: string;
  minWidth?: number;
  align?: "left" | "center" | "right";
  sortable?: boolean;
  renderCell?: (row: T) => ReactNode;
};

type BaseDataGridProps<T extends { id: string }> = {
  columns: BaseDataGridColumn<T>[];
  rows: T[];
  rowCount: number;
  page: number;
  pageSize: number;
  loading?: boolean;
  error?: string;
  emptyMessage?: string;
  orderBy?: string;
  order?: SortDirection;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onSortChange?: (field: string) => void;
};

export function BaseDataGrid<T extends { id: string }>({
  columns,
  rows,
  rowCount,
  page,
  pageSize,
  loading = false,
  error,
  emptyMessage = "Data belum tersedia.",
  orderBy,
  order = "asc",
  onPageChange,
  onPageSizeChange,
  onSortChange,
}: BaseDataGridProps<T>) {
  const screens = Grid.useBreakpoint();
  return (
    <div className="table-wrap">
      {error ? (
        <Alert type="error" title={error} showIcon />
      ) : (
        <Table<T>
          rowKey="id"
          loading={loading}
          pagination={false}
          dataSource={rows}
          scroll={{
            x: columns.reduce((width, c) => width + (c.minWidth ?? 140), 0),
            y: 640,
          }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={emptyMessage}
              />
            ),
          }}
          columns={columns.map((column) => {
            const key = String(column.field);
            const action = key === "actions" || key === "detail";
            return {
              key,
              title: column.headerName,
              align: column.align,
              width: column.minWidth,
              fixed: action ? "end" : undefined,
              sorter: !!(column.sortable && onSortChange),
              sortOrder:
                orderBy !== key
                  ? null
                  : order === "desc"
                    ? "descend"
                    : "ascend",
              sortIcon: ({ sortOrder }) =>
                sortOrder === "ascend" ? (
                  <CaretUpIcon />
                ) : sortOrder === "descend" ? (
                  <CaretDownIcon />
                ) : (
                  <ArrowsDownUpIcon />
                ),
              render: (_, row) =>
                column.renderCell
                  ? column.renderCell(row)
                  : String(row[column.field as keyof T] ?? "-"),
            };
          })}
          onChange={(_, __, sorter) => {
            if (!Array.isArray(sorter) && sorter.columnKey)
              onSortChange?.(String(sorter.columnKey));
          }}
        />
      )}
      <Pagination
        current={page + 1}
        total={rowCount}
        pageSize={pageSize}
        showSizeChanger
        pageSizeOptions={[10, 25, 50, 100]}
        simple={screens.xs}
        showLessItems
        responsive
        showTotal={(total, [start, end]) =>
          start + "–" + end + " dari " + total.toLocaleString("id-ID") + " data"
        }
        onChange={(next, size) =>
          size !== pageSize ? onPageSizeChange(size) : onPageChange(next - 1)
        }
      />
    </div>
  );
}
