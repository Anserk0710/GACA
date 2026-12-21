import assert from "node:assert/strict";
import test from "node:test";
import {
  annualCard,
  flags,
  inspectionSchema,
  keys,
  nextMonth,
  signatureSchema,
} from "../src/features/apar/model";
import { hasPermission } from "../src/features/auth/permissions";

const check = {
  assetId: "unit",
  date: "2024-01-31",
  bodyCondition: "Baik",
  hoseCondition: "Tidak Berlaku",
  leverCondition: "Baik",
  bracketCondition: "Baik",
  signature: [
    [
      [0, 1],
      [8, 9],
    ],
  ],
};
test("Setiap komponen wajib diisi dan setiap kondisi tidak baik memerlukan keterangan", () => {
  assert.ok(inspectionSchema.safeParse(check).success);
  for (const key of keys) {
    assert.equal(
      inspectionSchema.safeParse({ ...check, [key]: undefined }).success,
      false,
    );
    const bad = { ...check, [key]: "Tidak Baik" };
    assert.equal(
      inspectionSchema.safeParse({ ...bad, notes: "  " }).success,
      false,
    );
    assert.ok(inspectionSchema.safeParse({ ...bad, notes: "Rusak" }).success);
  }
});
test("Nama dan ID pemeriksa dari klien diabaikan, tanggal dan paraf harus valid", () => {
  const record = inspectionSchema.parse({
    ...check,
    inspectorName: "Lain",
    inspectorUserId: "palsu",
  });
  assert.ok(!("inspectorName" in record || "inspectorUserId" in record));
  for (const date of ["2025-02-29", "9999-12-31"])
    assert.ok(!inspectionSchema.safeParse({ ...check, date }).success);
  for (const invalid of [
    undefined,
    [],
    [
      [
        [0, 0],
        [0, 0],
      ],
    ],
    [
      [
        [-1, 0],
        [10, 10],
      ],
    ],
    "data:invalid",
  ])
    assert.ok(!signatureSchema.safeParse(invalid).success);
});
test("Kartu menyimpan semua kunjungan dalam 12 bulan dan memisahkan tahun", () => {
  const card = annualCard(
    [check, check, { date: "2023-01-31" }, { date: "2024-12-31" }],
    "2024",
  );
  assert.equal(card.length, 12);
  assert.equal(card[0].records.length, 2);
  assert.equal(card[1].records.length, 0);
  assert.equal(card[11].records.length, 1);
  assert.equal(nextMonth(check.date), "2024-02-29");
  assert.equal(nextMonth("2024-12-31"), "2025-01-31");
});
test("Jadwal dan masa berlaku dinilai terpisah termasuk batas hari", () => {
  const info = {
    next: "2025-01-08",
    expiry: "2025-01-01",
    complete: true,
    open: 2,
  };
  assert.deepEqual(flags(info, "2025-01-01"), {
    all: true,
    soon: true,
    late: false,
    expired: false,
    open: true,
    incomplete: false,
  });
  assert.ok(flags(info, "2025-01-09").late);
  assert.ok(flags(info, "2025-01-08").expired);
  assert.ok(!flags({ ...info, next: "", expiry: "" }, "2025-01-09").late);
});
test("Hak inspeksi tidak memberikan hak kelola aset", () => {
  assert.ok(hasPermission("PIC_ASSET", "apar_inspect"));
  assert.ok(!hasPermission("PIC_ASSET", "assets_manage"));
  assert.ok(!hasPermission("MANAGER", "apar_inspect"));
  assert.ok(!hasPermission("USER", "apar_view"));
});
