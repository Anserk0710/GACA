import { cents, formatAmount } from "../assets/valuation";

export const numericFields = ["unitPrice", "quantity", "price", "rate", "book"];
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
  quantity: "Jumlah unit",
  unitPrice: "Harga per unit",
  price: "Total perolehan",
  rate: "Penyusutan per tahun (%)",
  book: "Nilai buku saat ini",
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
  const totals: Record<string, bigint> = {},
    status: Record<string, number> = {},
    condition: Record<string, number> = {};
  for (const row of rows) {
    if (row.price)
      totals[row.currency] =
        (totals[row.currency] ?? BigInt(0)) + cents(row.price);
    status[row.status] = (status[row.status] ?? 0) + 1;
    condition[row.condition] = (condition[row.condition] ?? 0) + 1;
  }
  return { rows, totals, status, condition };
}

export function totalLabel(totals: Record<string, bigint>) {
  return (
    Object.entries(totals)
      .map(([currency, value]) => {
        const fraction = value % BigInt(100);
        return (
          currency +
          " " +
          (value / BigInt(100)).toLocaleString("id-ID") +
          (fraction ? "," + String(fraction).padStart(2, "0") : "")
        );
      })
      .join(" · ") || "—"
  );
}

export function displayCell(row: ReportRow, field: keyof typeof labels) {
  return numericFields.includes(field) && row[field]
    ? formatAmount(row[field])
    : row[field] || "—";
}
