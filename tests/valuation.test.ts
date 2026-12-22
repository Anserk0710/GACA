import assert from "node:assert/strict";
import test from "node:test";
import { assetDefaults, assetFormSchema } from "../src/features/assets/schemas";
import { formatCurrency, valuation } from "../src/features/assets/valuation";

test("Harga per unit dan penyusutan tetap pada ulang tahun pembelian", () => {
  const at = (date: string) =>
    valuation(10, "500000", "30", "2025-05-04", date)!;
  assert.equal(at("2026-05-03").book, "5000000.00");
  assert.equal(at("2026-05-04").book, "3500000.00");
  assert.equal(at("2027-05-04").book, "2000000.00");
  assert.equal(at("2035-01-01").book, "0.00");
  assert.deepEqual(at("2026-05-04").schedule().at(-1), {
    date: "2029-05-04",
    depreciation: "500000.00",
    book: "0.00",
  });
});

test("Pembelian 29 Februari, pembulatan sen, dan aset tanpa penyusutan", () => {
  const values = valuation(3, "0.01", "50", "2024-02-29", "2025-02-28")!;
  assert.equal(values.book, "0.01");
  assert.equal(values.schedule()[1].depreciation, "0.01");
  assert.equal(valuation(2, "15.25")!.book, "30.50");
  assert.equal(valuation(1, null), null);
});

test("Validasi jumlah, persentase, serta kelengkapan data pembelian", () => {
  const asset = {
    ...assetDefaults,
    name: "Kursi",
    categoryId: "c",
    typeId: "t",
    currentBranchId: "b",
  };
  assert.equal(
    assetFormSchema.parse({ ...asset, quantity: undefined }).quantity,
    1,
  );
  const zero = assetFormSchema.parse({
    ...asset,
    currency: " idr ",
    purchasePrice: 0,
    purchaseDate: "2024-02-29",
  });
  assert.equal(zero.currency, "IDR");
  assert.equal(zero.purchasePrice, "0");
  assert.match(formatCurrency("12.34", "12!"), /12,34 .*tidak valid/);
  for (const input of [
    { quantity: 0 },
    { currency: "12!" },
    { purchasePrice: "19.999" },
    { purchasePrice: "1000000000000" },
    { purchaseDate: "2026-02-30" },
    { warrantyStartDate: "0999-12-31" },
    { warrantyStartDate: "2026-02-02", warrantyEndDate: "2026-02-01" },
    { quantity: "1.5" },
    { depreciationRate: "101" },
    { depreciationRate: "20" },
  ])
    assert.equal(
      assetFormSchema.safeParse({ ...asset, ...input }).success,
      false,
    );
  assert.equal(
    assetFormSchema.parse({
      ...asset,
      quantity: "10",
      purchaseDate: "2026-01-01",
      purchasePrice: "15000",
      depreciationRate: "12.5",
    }).quantity,
    10,
  );
});
