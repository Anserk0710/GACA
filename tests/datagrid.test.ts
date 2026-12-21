import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BaseDataGrid } from "../src/components/datagrid/BaseDataGrid";
import {
  AssetStatusChip,
  AssetConditionChip,
} from "../src/features/assets/components/AssetChips";

test("Tabel menampilkan halaman kedua dari server tanpa memotong baris lagi", () => {
  const rows = [{ id: "internal-11", name: "Proyektor" }];
  const html = renderToStaticMarkup(
    createElement(BaseDataGrid<(typeof rows)[number]>, {
      rows,
      columns: [{ field: "name", headerName: "Nama" }],
      page: 1,
      pageSize: 10,
      rowCount: 11,
      onPageChange() {},
      onPageSizeChange() {},
    }),
  );
  assert.match(html, /data-row-key="internal-11"/);
  assert.match(html, /Proyektor/);
  assert.match(html, /11–11 dari 11 data/);
});

test("SSR menyematkan kolom aksi dan detail pada header dan baris sebelum ukuran layar diketahui", () => {
  for (const field of ["actions", "detail"]) {
    const html = renderToStaticMarkup(
      createElement(BaseDataGrid<{ id: string }>, {
        columns: [
          { field: "id", headerName: "ID" },
          { field, headerName: "Aksi" },
        ],
        rows: [{ id: "1" }],
        rowCount: 1,
        page: 0,
        pageSize: 10,
        onPageChange() {},
        onPageSizeChange() {},
      }),
    );
    assert.match(html, /<th [^>]*ant-table-cell-fix-end[^>]*>Aksi<\/th>/);
    assert.match(html, /<td [^>]*ant-table-cell-fix-end/);
    assert.doesNotMatch(html, /<th [^>]*ant-table-cell-fix-end[^>]*>ID<\/th>/);
  }
});

test("Status dan kondisi menampilkan label aset dalam bahasa Indonesia", () => {
  assert.match(
    renderToStaticMarkup(createElement(AssetStatusChip, { status: "IN_USE" })),
    />Dipakai</,
  );
  assert.match(
    renderToStaticMarkup(
      createElement(AssetConditionChip, { condition: "NEED_REPAIR" }),
    ),
    />Perlu Perbaikan</,
  );
});
