export const columns = {
  assetCode: "Kode aset",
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
  quantity: "Jumlah unit",
  depreciationRate: "Penyusutan per tahun (%)",
};
export const keys = Object.keys(columns) as (keyof typeof columns)[];
const legacy28 = keys
  .filter((k) => k !== "branchCode" && k !== "departmentCode")
  .map((k) =>
    k === "branch" ? "branchCode" : k === "department" ? "departmentCode" : k,
  );
export const templateKeys = legacy28
  .filter((k) => k !== "categoryCode" && k !== "typeCode")
  .map((k) =>
    k === "category" ? "categoryCode" : k === "type" ? "typeCode" : k,
  );
export const headers: string[] = templateKeys.map((k) => columns[k]);
export type ImportRow = {
  line: number;
  target?: string;
  problem?: string;
  skip?: boolean;
  values: Partial<Record<keyof typeof columns, string>>;
};
export const limit = 1000;
export function template() {
  return downloadExcel(
    "Template-aset",
    headers,
    [],
    [
      "",
      "Laptop GA",
      "DPS",
      "ELK",
      "LPTP",
      "00123",
      "Lenovo",
      "T14",
      "",
      "GA",
      "Lantai 1",
      "Ani",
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
      "1",
      "20",
    ],
  );
}
export async function readExcel(buffer: ArrayBuffer): Promise<ImportRow[]> {
  const { Workbook } = (await import("exceljs")).default;
  const book = await new Workbook().xlsx.load(buffer);
  const sheet = book.getWorksheet("Aset");
  const fields =
    sheet &&
    [templateKeys, legacy28, keys, keys.slice(1), keys.slice(1, -2)].find(
      (list) =>
        sheet.columnCount === list.length &&
        list.every(
          (k, i) =>
            sheet
              .getRow(1)
              .getCell(i + 1)
              .text.trim() === columns[k],
        ),
    );
  if (!sheet || !fields)
    throw new Error("Gunakan lembar Aset dan urutan kolom dari template.");
  const rows: ImportRow[] = [];
  sheet.eachRow((row, line) => {
    if (line === 1) return;
    const values: ImportRow["values"] = {};
    let problem: string | undefined;
    fields.forEach((key, i) => {
      const cell = row.getCell(i + 1);
      const value = cell.value;
      if (value == null) return;
      if (key === "serialNumber" && (typeof value === "number" || typeof value === "boolean" || value instanceof Date)) {
        problem = `Baris ${line} harus menyimpan nomor seri sebagai teks.`;
        return;
      }
      if (
        typeof value === "object" &&
        !(value instanceof Date) &&
        !("richText" in value)
      ) {
        problem =
          "Baris " + line + " berisi rumus atau objek. Tempel sebagai nilai.";
        return;
      }
      const text =
        value instanceof Date
          ? value.toISOString().slice(0, 10)
          : cell.text.trim();
      if (text) values[key] = text;
    });
    if (problem || Object.keys(values).length)
      rows.push({ line, values, problem });
    if (rows.length > limit)
      throw new Error("Maksimal " + limit + " baris per impor.");
  });
  if (!rows.length) throw new Error("Lembar Aset kosong.");
  if (new Blob([JSON.stringify(rows)]).size > 9 * 1024 * 1024)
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
    if (example || headers[0] === columns.assetCode) column.numFmt = "@";
  });
  if (
    rows.length &&
    headers[0] === columns.assetCode &&
    templateKeys.every((key, i) => headers[i] === columns[key])
  ) {
    sheet.eachRow((row, i) => {
      if (i > 1)
        row.eachCell((cell, j) => {
          cell.protection = { locked: j === 1 };
        });
    });
    await sheet.protect("", {
      selectLockedCells: true,
      selectUnlockedCells: true,
    });
  }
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

export const modes = {
  create: "Import aset baru",
  update: "Update saja",
  auto: "Import & update otomatis",
  table: "Update dari tabel",
};
export type Mode = keyof typeof modes;
export type BatchOptions = {
  mode: Mode;
  fileName: string;
  confirm?: boolean;
  reason?: string;
  allowMasters?: boolean;
  allowMove?: boolean;
};
export const masterCodes = {
  branch: "branchCode",
  category: "categoryCode",
  type: "typeCode",
  department: "departmentCode",
  location: "locationCode",
  pic: "employeeNumber",
} as const;
export function differences(
  before: ImportRow["values"] = {},
  after: ImportRow["values"] = {},
) {
  return keys.filter((k) => k !== "assetCode" && before[k] !== after[k]);
}
