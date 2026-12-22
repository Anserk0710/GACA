import test from "node:test";
import assert from "node:assert/strict";
import { hasPermission } from "../src/features/auth/permissions";

test("Akses batch dan rollback dibatasi pada admin", () => {
  for (const role of ["MANAGER", "USER", "VIEWER", "PIC_ASSET"] as const)
    for (const action of [
      "assets_import",
      "assets_update_excel",
      "assets_update_table",
      "assets_export_template",
      "assets_batch_history",
      "assets_rollback",
      "assets_update_finance",
    ] as const)
      assert.equal(hasPermission(role, action), false);
});

test(
  "Impor campuran, konflik dan rollback pada MariaDB lokal",
  { skip: !process.env.BATCH_TEST_URL },
  async (t) => {
    const url = new URL(process.env.BATCH_TEST_URL!);
    assert.equal(url.hostname, "127.0.0.1");
    assert.equal(url.pathname, "/gaca_batch_test");
    process.env.DATABASE_URL = url.href;
    const { db } = await import("../src/lib/prisma/db");
    t.after(async () => {
      await db.$disconnect();
    });
    const { processRows, rollbackBatch } =
      await import("../src/features/reports/import-assets");
    const suffix = crypto.randomUUID().slice(0, 5).toUpperCase();
    const user = await db.user.create({
      data: {
        name: "Tester",
        email: suffix + "@example.org",
        passwordHash: "-",
        role: "ADMIN_GA",
      },
    });
    const values = {
      name: "Laptop",
      branch: "Bali " + suffix,
      branchCode: suffix,
      category: "Kantor " + suffix,
      categoryCode: suffix,
      type: "Laptop",
      location: "Gudang",
      purchasePrice: "100",
      currency: "idr",
      purchaseDate: "2024-02-29",
      warrantyStartDate: "2024-03-01",
      warrantyEndDate: "2025-03-01",
      quantity: "2",
    };
    const input = [
      { line: 2, values },
      { line: 3, values: { ...values, assetCode: "unknown" } },
      { line: 4, values: { ...values, serialNumber: suffix } },
    ];
    const options = {
      mode: "auto" as const,
      fileName: "test.xlsx",
      reason: "Uji batch",
      allowMasters: true,
      allowMove: true,
    };
    const invalid = await processRows(
      [
        { currency: "12!" },
        { purchaseDate: "2026-02-30" },
        { purchasePrice: "19.999" },
        { warrantyEndDate: "2024-02-28" },
      ].map((fields, i) => ({ line: i + 2, values: { ...values, ...fields } })),
      options,
      user,
    );
    assert.ok(invalid.results.every((row) => row.state === "Gagal"));
    const preview = await processRows(input, options, user);
    assert.deepEqual(
      preview.results.map((r) => r.state),
      ["Valid", "Gagal", "Valid"],
    );
    const created = await processRows(
      input,
      { ...options, confirm: true },
      user,
    );
    const assetCode = created.results[0].assetCode!;
    assert.ok(assetCode);
    const serialPreview = await processRows(
      ["A" + suffix, "a" + suffix, "Ａ" + suffix, suffix.toLowerCase(), ""].map(
        (serialNumber, i) => ({
          line: i + 2,
          values: { ...values, serialNumber },
        }),
      ),
      options,
      user,
    );
    assert.deepEqual(
      serialPreview.results.map((r) => r.state),
      ["Valid", "Gagal", "Gagal", "Gagal", "Valid"],
    );
    const update = [
      {
        line: 1,
        values: {
          assetCode,
          purchasePrice: "0",
          name: " ",
          branch: "Baru " + suffix,
          branchCode: "Z" + suffix.slice(1),
        },
      },
    ];
    const check = await processRows(
      update,
      { ...options, mode: "table" },
      user,
    );
    assert.ok(check.results[0].move);
    assert.equal(check.results[0].after?.name, "Laptop");
    assert.equal(check.results[0].after?.location, undefined);
    update[0] = Object.assign(update[0], { target: check.results[0].target });
    for (const restriction of [
      { reason: "" },
      { allowMove: false },
      { allowMasters: false },
    ]) {
      const denied = await processRows(
        update,
        { ...options, confirm: true, ...restriction },
        user,
      );
      assert.equal(denied.results[0].state, "Gagal");
    }
    await assert.rejects(
      processRows(update, options, { ...user, role: "MANAGER" }),
      /FORBIDDEN/,
    );
    const saved = await processRows(
      update,
      { ...options, mode: "table", confirm: true },
      user,
    );
    assert.equal(saved.results[0].state, "Berhasil", saved.results[0].message);
    assert.equal(
      (await processRows(update, { ...options, confirm: true }, user))
        .results[0].state,
      "Gagal",
    );
    await assert.rejects(rollbackBatch(saved.batchId!, " ", user));
    await assert.rejects(
      rollbackBatch(saved.batchId!, "Tes", { ...user, role: "VIEWER" }),
      /FORBIDDEN/,
    );
    await rollbackBatch(saved.batchId!, "Salah harga", user);
    const old = await db.asset.findUniqueOrThrow({
      where: { assetCode },
      include: { purchase: true, movements: true },
    });
    assert.equal(old.purchase?.purchasePrice?.toString(), "100");
    assert.equal(
      old.movements.filter((m) => m.movementType === "TRANSFERRED").length,
      2,
    );
    const mixed = await processRows(
      [
        { line: 1, values: { assetCode, serialNumber: suffix } },
        { line: 2, values: { assetCode, brand: "Lenovo" } },
        { line: 3, values: { assetCode, quantity: "3" } },
        { line: 4, values: { name: "Tidak ada kode" } },
      ],
      { ...options, mode: "update" },
      user,
    );
    assert.deepEqual(
      mixed.results.map((r) => r.state),
      ["Gagal", "Valid", "Gagal", "Gagal"],
    );
    assert.equal(
      await db.auditLog.count({
        where: { recordId: old.id, action: "IMPORT" },
      }),
      2,
    );
    const rollback = await rollbackBatch(created.batchId!, "Salah file", user);
    assert.deepEqual(
      rollback.results.map((r) => r.state),
      ["Dilewati", "Berhasil"],
    );
    assert.equal(
      (await db.asset.findUniqueOrThrow({ where: { serialNumber: suffix } }))
        .status,
      "ARCHIVED",
    );
    await assert.rejects(rollbackBatch(created.batchId!, "Ulang", user));

    // GACA-016: simultaneous submissions share a prefix, never a serial.
    const { retryAssetCode, saveAsset } =
      await import("../src/features/assets/save-asset");
    const { assetFormSchema, assetDefaults } =
      await import("../src/features/assets/schemas");
    const create = (serialNumber: string) =>
      retryAssetCode(() =>
        db.$transaction((tx) =>
          saveAsset(
            tx,
            assetFormSchema.parse({
              ...assetDefaults,
              name: "Laptop",
              categoryId: old.categoryId,
              typeId: old.typeId,
              currentBranchId: old.currentBranchId,
              serialNumber,
            }),
            user.id,
          ),
        ),
      );
    const pair = await Promise.all([
      create(suffix + "-a"),
      create(suffix + "-b"),
    ]);
    assert.notEqual(pair[0].assetCode, pair[1].assetCode);
    let attempts = 0;
    await assert.rejects(
      retryAssetCode(() => {
        attempts++;
        return db.asset.create({
          data: {
            name: "Laptop",
            categoryId: old.categoryId,
            typeId: old.typeId,
            currentBranchId: old.currentBranchId,
            serialNumber: suffix + "-a",
            assetCode: crypto.randomUUID(),
          },
        });
      }),
      { code: "P2002" },
    );
    assert.equal(attempts, 1);
    assert.equal(
      await db.auditLog.count({
        where: { recordId: { in: pair.map((a) => a.id) }, action: "CREATE" },
      }),
      2,
    );
    const batches = await Promise.all(
      ["-c", "-d"].map((end) =>
        processRows(
          [{ line: 2, values: { ...values, serialNumber: suffix + end } }],
          { ...options, confirm: true },
          user,
        ),
      ),
    );
    assert.ok(batches.every((b) => b.results[0].state === "Berhasil"));
    assert.notEqual(
      batches[0].results[0].assetCode,
      batches[1].results[0].assetCode,
    );
  },
);

test(
  "1.000 aset dengan pembelian, perubahan individual dan rollback",
  { skip: !process.env.BATCH_TEST_URL },
  async (t) => {
    const url = new URL(process.env.BATCH_TEST_URL!);
    assert.equal(url.hostname, "127.0.0.1");
    assert.equal(url.pathname, "/gaca_batch_test");
    process.env.DATABASE_URL = url.href;
    const { db } = await import("../src/lib/prisma/db");
    t.after(async () => {
      await db.$disconnect();
    });
    const { processRows, rollbackBatch } =
      await import("../src/features/reports/import-assets");
    const suffix = crypto.randomUUID().slice(0, 5).toUpperCase();
    const user = await db.user.create({
      data: {
        name: "Tester",
        email: suffix + "@example.org",
        passwordHash: "-",
        role: "SUPER_ADMIN",
      },
    });
    const settings = {
      mode: "create" as const,
      fileName: "1000.xlsx",
      reason: "Uji performa",
      allowMasters: true,
      confirm: true,
    };
    const input = Array.from({ length: 1000 }, (_, i) => ({
      line: i + 2,
      values: {
        name: "Laptop " + i,
        branch: "Bali " + suffix,
        branchCode: suffix,
        category: "Kantor " + suffix,
        categoryCode: suffix,
        type: "Laptop",
        purchasePrice: "15500.25",
        purchaseDate: "2024-02-29",
        depreciationRate: "10",
        serialNumber: suffix + "-" + i,
      },
    }));
    await assert.rejects(
      processRows(
        [...input, { line: 1002, values: { name: "Overflow" } }],
        settings,
        user,
      ),
    );
    const start = Date.now();
    const created = await processRows(input, settings, user);
    assert.equal(
      created.results.filter((r) => r.state === "Berhasil").length,
      1000,
    );
    const create = Date.now();
    const { findMany, findUnique } = db.asset;
    const lookup = t.mock.fn(findMany);
    const single = t.mock.fn(findUnique);
    Object.assign(db.asset, { findMany: lookup, findUnique: single });
    try {
      for (const size of [1, 500]) {
        lookup.mock.resetCalls();
        const result = await processRows(
          input.slice(0, size),
          { ...settings, confirm: false },
          user,
        );
        assert.equal(
          result.results.filter(
            (r) => r.message === "Nomor seri sudah digunakan.",
          ).length,
          size,
        );
        assert.equal(lookup.mock.callCount(), 1);
        assert.equal(single.mock.callCount(), 0);
      }
    } finally {
      Object.assign(db.asset, { findMany, findUnique });
    }
    const updates = created.results.map((r, i) => ({
      line: r.line,
      values: {
        assetCode: r.assetCode,
        purchasePrice: i + 100 + ".25",
        quantity: "5",
        condition: "FAIR",
      },
    }));
    const startPreview = Date.now();
    const preview = await processRows(
      updates,
      { ...settings, mode: "update", confirm: false },
      user,
    );
    assert.equal(
      preview.results.filter((r) => r.state === "Valid").length,
      1000,
    );
    const view = Date.now();
    const saved = await processRows(
      updates.map((r, i) => ({ ...r, target: preview.results[i].target })),
      { ...settings, mode: "update" },
      user,
    );
    const save = Date.now();
    assert.equal(
      saved.results.filter((r) => r.state === "Berhasil").length,
      1000,
    );
    const asset = () =>
      db.asset.findUniqueOrThrow({
        where: { assetCode: updates[999].values.assetCode },
        include: { purchase: true },
      });
    assert.equal(
      (await asset()).purchase?.purchasePrice?.toString(),
      "1099.25",
    );
    assert.equal(
      (await asset()).purchase?.purchaseDate?.toISOString().slice(0, 10),
      "2024-02-29",
    );
    const reverted = await rollbackBatch(saved.batchId!, "Batal", user);
    assert.equal(
      reverted.results.filter((r) => r.state === "Berhasil").length,
      1000,
    );
    assert.equal(
      (await asset()).purchase?.purchasePrice?.toString(),
      "15500.25",
    );
    t.diagnostic(
      JSON.stringify({
        create: create - start,
        preview: view - startPreview,
        save: save - view,
        rollback: Date.now() - save,
      }),
    );
    await db.importBatch.update({
      where: { id: created.batchId },
      data: { createdAt: new Date(Date.now() - 30 * 86400000) },
    });
    await assert.rejects(
      rollbackBatch(created.batchId!, "Kedaluwarsa", user),
      /30 hari/,
    );
  },
);
