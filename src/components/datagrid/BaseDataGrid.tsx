"use client";

import type { ReactNode } from "react";

import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import TableSortLabel from "@mui/material/TableSortLabel";
import Typography from "@mui/material/Typography";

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
    return (
        <Paper
      variant="outlined"
      sx={{
        overflow: "hidden",
        borderRadius: 3,
        bgcolor: "background.paper",
      }}
    >
      <TableContainer sx={{ maxHeight: 640 }}>
        <Table stickyHeader size="small" aria-label="master data grid">
          <TableHead>
            <TableRow>
              {columns.map((column) => {
                const field = String(column.field);
                const sortable = Boolean(column.sortable && onSortChange);

                return (
                  <TableCell
                    key={field}
                    align={column.align ?? "left"}
                    sx={{
                      minWidth: column.minWidth,
                      bgcolor: "background.default",
                      fontWeight: 700,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {sortable ? (
                      <TableSortLabel
                        active={orderBy === field}
                        direction={orderBy === field ? order : "asc"}
                        onClick={() => onSortChange?.(field)}
                      >
                        {column.headerName}
                      </TableSortLabel>
                    ) : (
                      column.headerName
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={columns.length || 1}>
                  <Box
                    sx={{
                      py: 6,
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      gap: 2,
                    }}
                  >
                    <CircularProgress size={24} />
                    <Typography color="text.secondary">Memuat data...</Typography>
                  </Box>
                </TableCell>
              </TableRow>
            ) : null}

            {!loading && error ? (
              <TableRow>
                <TableCell colSpan={columns.length || 1}>
                  <Box sx={{ py: 6, textAlign: "center" }}>
                    <Typography color="error">{error}</Typography>
                  </Box>
                </TableCell>
              </TableRow>
            ) : null}

            {!loading && !error && rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length || 1}>
                  <Box sx={{ py: 6, textAlign: "center" }}>
                    <Typography color="text.secondary">{emptyMessage}</Typography>
                  </Box>
                </TableCell>
              </TableRow>
            ) : null}

            {!loading &&
              !error &&
              rows.map((row) => (
                <TableRow hover key={row.id}>
                  {columns.map((column) => {
                    const field = String(column.field);
                    const value = row[column.field as keyof T];

                    return (
                      <TableCell key={field} align={column.align ?? "left"}>
                        {column.renderCell ? column.renderCell(row) : String(value ?? "-")}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={rowCount}
        page={page}
        rowsPerPage={pageSize}
        rowsPerPageOptions={[10, 25, 50, 100]}
        labelRowsPerPage="Baris per halaman"
        onPageChange={(_, newPage) => onPageChange(newPage)}
        onRowsPerPageChange={(event) => {
          onPageSizeChange(Number(event.target.value));
        }}
      />
    </Paper>
    );
}