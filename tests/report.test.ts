import assert from "node:assert/strict";
import test from "node:test";
import { reportData, totalLabel } from "../src/features/reports/report";

const asset = {
  id: "1",
  assetCode: "A1",
  name: "Meja",
  category: "Kantor",
  type: "Meja",
  serialNumber: "",
  branch: "Bali",
  department: "GA",
  location: "Gudang",
  pic: "Adi",
  date: "2026-01-01",
  quantity: "1",
  unitPrice: "0.10",
  rate: "",
  book: "0.10",
  price: "0.10",
  currency: "IDR",
  condition: "Baik",
  status: "Tersedia",
};
test("Filter cabang dan kedua batas tanggal berlaku untuk baris dan total per mata uang", () => {
  const result = reportData(
    [
      asset,
      { ...asset, id: "2", price: "0.20" },
      { ...asset, id: "3", currency: "USD" },
      { ...asset, id: "4", date: "" },
      { ...asset, id: "5", branch: "Jakarta" },
    ],
    { branch: "Bali", from: asset.date, to: asset.date },
  );
  assert.deepEqual(
    result.rows.map((r) => r.id),
    ["1", "2", "3"],
  );
  assert.deepEqual(result.totals, { IDR: BigInt(30), USD: BigInt(10) });
  assert.deepEqual(result.status, { Tersedia: 3 });
});

test("Setiap filter pilihan mengecualikan aset yang tidak cocok", () => {
  for (const key of [
    "branch",
    "category",
    "type",
    "location",
    "department",
    "pic",
    "condition",
    "status",
  ] as const) {
    const other = { ...asset, id: "2", [key]: "Lain" };
    const result = reportData([asset, other], { [key]: asset[key] });
    assert.deepEqual(result.rows, [asset]);
  }
});

test("GACA-017 total besar tetap tepat hingga satu sen di layar dan cetak", () => {
  const rows = Array(100).fill({ ...asset, price: "999999999999.99" });
  const { totals } = reportData(rows, {});
  assert.equal(totals.IDR, BigInt("9999999999999900"));
  assert.equal(totalLabel(totals), "IDR 99.999.999.999.999");
  assert.equal(
    totalLabel(reportData([...rows, { ...asset, price: "0.01" }], {}).totals),
    "IDR 99.999.999.999.999,01",
  );
});
