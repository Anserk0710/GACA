export const labels = {
  assetCode: "Kode aset",
  name: "Nama aset",
  category: "Kategori",
  type: "Tipe",
  serialNumber: "Nomor seri",
  branch: "Cabang",
  department: "Departemen",
  location: "Lokasi",
  pic: "PIC",
  date: "Tanggal perolehan",
  price: "Harga perolehan",
  currency: "Mata uang",
  condition: "Kondisi",
  status: "Status",
};
export const fields = Object.keys(labels) as (keyof typeof labels)[];
export const filterFields = [
  "branch",
  "department",
  "location",
  "category",
  "type",
  "pic",
  "status",
  "condition",
] as const;
export type Filters = Partial<
  Record<(typeof filterFields)[number] | "from" | "to", string>
>;
export type ReportRow = Record<keyof typeof labels | "id", string>;

export function reportData(assets: ReportRow[], filters: Filters) {
  const rows = assets.filter(
    (row) =>
      filterFields.every((key) => !filters[key] || filters[key] === row[key]) &&
      (!filters.from || row.date >= filters.from) &&
      (!filters.to || (row.date && row.date <= filters.to)),
  );
  const totals: Record<string, number> = {},
    status: Record<string, number> = {},
    condition: Record<string, number> = {};
  for (const row of rows) {
    if (row.price)
      totals[row.currency] =
        (totals[row.currency] ?? 0) + Math.round(Number(row.price) * 100);
    status[row.status] = (status[row.status] ?? 0) + 1;
    condition[row.condition] = (condition[row.condition] ?? 0) + 1;
  }
  return { rows, totals, status, condition };
}

export function totalLabel(totals: Record<string, number>) {
  return (
    Object.entries(totals)
      .map(
        ([currency, cents]) =>
          currency + " " + (cents / 100).toLocaleString("id-ID"),
      )
      .join(" · ") || "—"
  );
}

export function displayCell(row: ReportRow, field: keyof typeof labels) {
  return field === "price" && row.price
    ? Number(row.price).toLocaleString("id-ID")
    : row[field] || "—";
}
