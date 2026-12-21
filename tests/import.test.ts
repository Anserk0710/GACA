import test from "node:test";
import assert from "node:assert/strict";
import { Workbook } from "exceljs";
import { headers, readExcel } from "../src/features/reports/excel";
test("Template kosong tidak diimpor, tanggal Excel dan nol awal nomor seri dipertahankan", async () => {
  const book = new Workbook();
  const sheet = book.addWorksheet("Aset");
  sheet.addRow(headers);
  sheet.addRow([]);
  sheet.addRow(["Meja", "Bali", "Kantor", "Meja", "001"]);
  sheet.getRow(3).getCell(headers.indexOf("Tanggal perolehan") + 1).value =
    new Date("2026-06-07");
  const rows = await readExcel(await book.xlsx.writeBuffer());
  assert.equal(rows.length, 1);
  assert.equal(rows[0].line, 3);
  assert.equal(rows[0].values.serialNumber, "001");
  assert.equal(rows[0].values.purchaseDate, "2026-06-07");
});

test("Tolak rumus dan struktur yang berbeda dari template", async () => {
  const book = new Workbook();
  const sheet = book.addWorksheet("Aset");
  sheet.addRow(headers);
  sheet.addRow([{ formula: "1+1", result: 2 }]);
  await assert.rejects(
    readExcel(await book.xlsx.writeBuffer()),
    /Baris 2 berisi rumus/,
  );
  sheet.getCell("A1").value = "Nama lain";
  await assert.rejects(
    readExcel(await book.xlsx.writeBuffer()),
    /urutan kolom/,
  );
});
