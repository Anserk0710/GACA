export const columns = {
  name: "Nama aset",
  branch: "Cabang",
  category: "Kategori",
  type: "Tipe",
  serialNumber: "Nomor seri",
  brand: "Merek",
  model: "Model",
  description: "Deskripsi",
  department: "Departemen",
  location: "Lokasi",
  pic: "PIC",
  branchCode: "Kode cabang",
  categoryCode: "Kode kategori",
  typeCode: "Kode tipe",
  departmentCode: "Kode departemen",
  locationCode: "Kode lokasi",
  employeeNumber: "Nomor karyawan",
  status: "Status",
  condition: "Kondisi",
  purchaseDate: "Tanggal perolehan",
  purchasePrice: "Harga perolehan",
  currency: "Mata uang",
  supplierName: "Pemasok",
  invoiceNumber: "Nomor faktur",
  warrantyStartDate: "Awal garansi",
  warrantyEndDate: "Akhir garansi",
  purchaseNotes: "Catatan pembelian",
};
export const headers: string[] = Object.values(columns);
export const keys = Object.keys(columns) as (keyof typeof columns)[];
export type ImportRow = {
  line: number;
  values: Partial<Record<keyof typeof columns, string>>;
};
export const limit = 500;
export function template() {
  return downloadExcel(
    "Template-aset",
    headers,
    [],
    [
      "Laptop GA",
      "Denpasar",
      "Electronic",
      "Laptop",
      "00123",
      "Lenovo",
      "T14",
      "",
      "General Affair",
      "Lantai 1",
      "Ani",
      "DPS",
      "ELK",
      "LPTP",
      "GA",
      "LT1",
      "001",
      "IN_USE",
      "GOOD",
      "2026-01-15",
      "12000000",
      "IDR",
      "Toko Komputer",
      "INV-001",
      "2026-01-15",
      "2027-01-15",
      "",
    ],
  );
}
export async function readExcel(buffer: ArrayBuffer): Promise<ImportRow[]> {
  const { Workbook } = (await import("exceljs")).default;
  const book = await new Workbook().xlsx.load(buffer);
  const sheet = book.getWorksheet("Aset");
  if (
    !sheet ||
    sheet.columnCount !== headers.length ||
    headers.some(
      (h, i) =>
        sheet
          .getRow(1)
          .getCell(i + 1)
          .text.trim() !== h,
    )
  )
    throw new Error("Gunakan lembar Aset dan urutan kolom dari template.");
  const rows: ImportRow[] = [];
  sheet.eachRow((row, line) => {
    if (line === 1) return;
    const values: ImportRow["values"] = {};
    keys.forEach((key, i) => {
      const cell = row.getCell(i + 1);
      const value = cell.value;
      if (value == null) return;
      if (
        typeof value === "object" &&
        !(value instanceof Date) &&
        !("richText" in value)
      )
        throw new Error(
          "Baris " + line + " berisi rumus atau objek. Tempel sebagai nilai.",
        );
      const text =
        value instanceof Date
          ? value.toISOString().slice(0, 10)
          : cell.text.trim();
      if (text) values[key] = text;
    });
    if (Object.keys(values).length) rows.push({ line, values });
    if (rows.length > limit)
      throw new Error("Maksimal " + limit + " baris per impor.");
  });
  if (!rows.length) throw new Error("Lembar Aset kosong.");
  if (new Blob([JSON.stringify(rows)]).size > 750000)
    throw new Error("Data terlalu besar. Pisahkan menjadi beberapa file.");
  return rows;
}

export async function downloadExcel(
  filename: string,
  headers: string[],
  rows: (string | number)[][],
  example?: string[],
) {
  const { Workbook } = (await import("exceljs")).default;
  const book = new Workbook();
  const sheet = book.addWorksheet("Aset", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  sheet.addRow(headers);
  sheet.addRows(rows);
  sheet.columns.forEach((column, i) => {
    column.width = Math.max(22, headers[i].length + 4);
    if (example) column.numFmt = "@";
  });
  const heading = sheet.getRow(1);
  heading.font = { bold: true, color: { argb: "FFFFFFFF" } };
  heading.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF0F3D5E" },
  };
  if (example) {
    const sample = book.addWorksheet("Contoh");
    sample.addRow(headers);
    sample.addRow(example);
    sample.columns.forEach((column) => (column.width = 24));
  }
  const url = URL.createObjectURL(
    new Blob([await book.xlsx.writeBuffer()], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename + ".xlsx";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
