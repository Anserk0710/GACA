import test from "node:test";
import assert from "node:assert/strict";
import { readFile, rmdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import {
  assetFilePath,
  fileExtension,
  saveAssetFile,
  removeAssetFile,
} from "../src/features/assets/files";

test("GACA-003 jenis file harus sesuai isi dan folder", async () => {
  const pdf = Buffer.from("%PDF-1.4\n%%EOF");
  assert.equal(fileExtension(pdf, "application/pdf", "documents"), "pdf");
  assert.equal(fileExtension(pdf, "application/pdf", "photos"), null);
  assert.equal(fileExtension(pdf, "image/png", "photos"), null);
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aZkAAAAASUVORK5CYII=",
    "base64",
  );
  assert.equal(fileExtension(png, "image/png", "photos"), "png");
  await assert.rejects(
    saveAssetFile(
      "a",
      "documents",
      new File(["teks"], "a.pdf", { type: "application/pdf" }),
    ),
    /FILE_TYPE_NOT_ALLOWED/,
  );
});

test("GACA-003 lampiran hanya dibaca dari folder privat aset pemilik", async (t) => {
  const asset = randomUUID();
  const pdf = "%PDF-1.4\n%%EOF";
  const meta = await saveAssetFile(
    asset,
    "documents",
    new File([pdf], "nota.exe", { type: "application/pdf" }),
  );
  t.after(async () => {
    await removeAssetFile(asset, "documents", meta.storagePath);
    await rmdir(`storage/uploads/assets/${asset}/documents`);
    await rmdir(`storage/uploads/assets/${asset}`);
  });
  assert.match(meta.storagePath, /\.pdf$/);
  assert.equal(
    await readFile(assetFilePath(asset, "documents", meta.storagePath), "utf8"),
    pdf,
  );
  await assert.rejects(readFile("public/" + meta.storagePath), {
    code: "ENOENT",
  });
  assert.throws(() => assetFilePath("lain", "documents", meta.storagePath));
  assert.throws(() => assetFilePath(asset, "photos", meta.storagePath));
  assert.throws(() =>
    assetFilePath(asset, "documents", meta.storagePath + "/../x"),
  );
});

test("GACA-013 ukuran lampiran tepat di batas dan lebih satu byte", async () => {
  for (const [folder, mib] of [
    ["documents", 2],
    ["documents", 10],
    ["photos", 5],
  ] as const) {
    const asset = randomUUID();
    const photo = folder === "photos";
    const bytes = new Uint8Array(mib * 1024 * 1024);
    bytes.set(photo ? [255, 216, 255] : Buffer.from("%PDF-"));
    bytes.set(
      photo ? [255, 217] : Buffer.from("%%EOF"),
      bytes.length - (photo ? 2 : 5),
    );
    const type = photo ? "image/jpeg" : "application/pdf";
    const meta = await saveAssetFile(
      asset,
      folder,
      new File([bytes], "test", { type }),
    );
    await removeAssetFile(asset, folder, meta.storagePath);
    await rmdir(`storage/uploads/assets/${asset}/${folder}`);
    await rmdir(`storage/uploads/assets/${asset}`);
    assert.equal(meta.sizeBytes, bytes.length);
    if (mib !== 2)
      await assert.rejects(
        saveAssetFile(asset, folder, new File([bytes, "x"], "test", { type })),
        /FILE_TOO_LARGE/,
      );
  }
});
