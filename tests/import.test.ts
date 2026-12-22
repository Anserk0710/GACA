import test from "node:test";
import assert from "node:assert/strict";
import { Workbook } from "exceljs";
import { columns, headers, readExcel } from "../src/features/reports/excel";
test("Template kosong tidak diimpor, tanggal Excel dan nol awal nomor seri dipertahankan", async () => {
  const book = new Workbook();
  const sheet = book.addWorksheet("Aset");
  sheet.addRow(headers);
  sheet.addRow([]);
  assert.ok(!headers.includes("Cabang") && !headers.includes("Departemen"));
  assert.equal(headers.length, 26);
  assert.ok(!headers.includes("Kategori") && !headers.includes("Tipe"));
  const asset = sheet.addRow([
    "",
    "Meja",
    "DPS",
    "KTR",
    "MJA",
    "001",
    "",
    "",
    "",
    "GA",
    "Lantai 1",
    "Ani",
    "LT1",
    "0012",
  ]);
  asset.getCell(headers.indexOf("Kode departemen") + 1).value = "GA";
  sheet.getRow(3).getCell(headers.indexOf("Tanggal perolehan") + 1).value =
    new Date("2026-06-07");
  const rows = await readExcel(await book.xlsx.writeBuffer());
  assert.equal(rows.length, 1);
  assert.equal(rows[0].line, 3);
  assert.equal(rows[0].values.branchCode, "DPS");
  assert.equal(rows[0].values.departmentCode, "GA");
  assert.equal(rows[0].values.categoryCode, "KTR");
  assert.equal(rows[0].values.typeCode, "MJA");
  assert.equal(rows[0].values.location, "Lantai 1");
  assert.equal(rows[0].values.pic, "Ani");
  assert.equal(rows[0].values.locationCode, "LT1");
  assert.equal(rows[0].values.employeeNumber, "0012");
  assert.equal(rows[0].values.serialNumber, "001");
  assert.equal(rows[0].values.purchaseDate, "2026-06-07");
});

test("Tolak rumus dan struktur yang berbeda dari template", async () => {
  const book = new Workbook();
  const sheet = book.addWorksheet("Aset");
  sheet.addRow(headers);
  sheet.addRow([{ formula: "1+1", result: 2 }]);
  assert.match(
    (await readExcel(await book.xlsx.writeBuffer()))[0].problem!,
    /Baris 2 berisi rumus/,
  );
  sheet.getCell("A1").value = "Nama lain";
  await assert.rejects(
    readExcel(await book.xlsx.writeBuffer()),
    /urutan kolom/,
  );
});

test("Template lama dan kolom jumlah serta tarif baru dapat dibaca", async () => {
  for (const legacy of [true, false]) {
    const book = new Workbook();
    const sheet = book.addWorksheet("Aset");
    sheet.addRow(legacy ? Object.values(columns).slice(1, -2) : headers);
    const row = sheet.addRow(legacy ? ["Kursi"] : ["", "Kursi"]);
    if (!legacy) {
      row.getCell(headers.length - 1).value = 10;
      row.getCell(headers.length).value = 12.5;
    }
    const [asset] = await readExcel(await book.xlsx.writeBuffer());
    assert.equal(asset.values.quantity, legacy ? undefined : "10");
    assert.equal(asset.values.depreciationRate, legacy ? undefined : "12.5");
  }
});

test("Kode aset dan seluruh 1.000 baris lolos, baris ke-1.001 ditolak", async () => {
  const book = new Workbook();
  const sheet = book.addWorksheet("Aset");
  sheet.addRow(headers);
  for (let i = 1; i <= 1001; i++) {
    sheet.addRow(["AST-" + i, "Meja"]);
    if (i === 999 || i === 1000) {
      const data = await readExcel(await book.xlsx.writeBuffer());
      assert.equal(data.length, i);
      assert.equal(data[i - 1].values.assetCode, "AST-" + i);
    }
  }
  await assert.rejects(readExcel(await book.xlsx.writeBuffer()), /1000/);
});

test("Templat sebelumnya tetap membaca nama dan kode cabang serta departemen", async () => {
  const book = new Workbook();
  const sheet = book.addWorksheet("Aset");
  sheet.addRow(Object.values(columns));
  sheet.addRow([
    "AST-1",
    "Meja",
    "Denpasar",
    "Kantor",
    "Meja",
    "001",
    "",
    "",
    "",
    "General Affair",
    "",
    "",
    "DPS",
    "",
    "",
    "GA",
  ]);
  const [row] = await readExcel(await book.xlsx.writeBuffer());
  assert.equal(row.values.branch, "Denpasar");
  assert.equal(row.values.department, "General Affair");
  assert.equal(row.values.branchCode, "DPS");
  assert.equal(row.values.departmentCode, "GA");
});

test("Templat 28 kolom tetap menerima nama dan kode kategori serta tipe", async () => {
  const book = new Workbook();
  const sheet = book.addWorksheet("Aset");
  const legacy = Object.values(columns)
    .filter((k) => k !== "Kode cabang" && k !== "Kode departemen")
    .map((k) =>
      k === "Cabang" || k === "Departemen" ? "Kode " + k.toLowerCase() : k,
    );
  sheet.addRow(legacy);
  sheet.addRow([
    "",
    "Meja",
    "DPS",
    "Kantor",
    "Meja",
    "",
    "",
    "",
    "",
    "GA",
    "",
    "",
    "KTR",
    "MJA",
  ]);
  const [row] = await readExcel(await book.xlsx.writeBuffer());
  assert.equal(row.values.category, "Kantor");
  assert.equal(row.values.type, "Meja");
  assert.equal(row.values.categoryCode, "KTR");
  assert.equal(row.values.typeCode, "MJA");
});

test("GACA-012 nomor seri angka berformat dan tanggal ditolak per baris", async () => {
  const book = new Workbook();
  const sheet = book.addWorksheet("Aset");
  sheet.addRow(headers);
  for (const serial of [123, "00123", "123", null, new Date(), true]) {
    const cell = sheet
      .addRow(["", "Meja"])
      .getCell(headers.indexOf(columns.serialNumber) + 1);
    cell.value = serial;
    if (serial === 123) cell.numFmt = "00000";
  }
  const rows = await readExcel(await book.xlsx.writeBuffer());
  for (const i of [0, 4, 5]) {
    assert.match(
      rows[i].problem!,
      new RegExp(`Baris ${i + 2} .*nomor seri sebagai teks`),
    );
    assert.equal(rows[i].values.serialNumber, undefined);
  }
  assert.deepEqual(
    rows.slice(1, 4).map((r) => r.values.serialNumber),
    ["00123", "123", undefined],
  );
  assert.ok(rows.slice(1, 4).every((r) => !r.problem));
});
