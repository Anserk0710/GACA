import assert from "node:assert/strict";
import test from "node:test";
import { printLabels, rolls } from "../src/features/qr/niimbot";

test("D11_H mengirim label berurutan, menolak cetak bersamaan dan menunggu konfirmasi", async () => {
  const jobs: string[][] = [];
  const status: string[] = [];
  const driver: NonNullable<Window["Niimbot"]> = {
    async identify() {
      return { modelId: 528 };
    },
    async disconnect() {},
    async printBatch(images, { size, onProgress }) {
      assert.equal(size.dpi, 300);
      assert.equal(size.w_px, 144);
      jobs.push(images);
      onProgress("label 1/" + images.length + ": sending…");
    },
  };
  const run = (images: string[]) =>
    printLabels(driver, images, rolls[0], (s) => status.push(s));
  const bulk = run(["B", "A"]);
  await assert.rejects(run(["C"]), /masih berlangsung/);
  await bulk;
  assert.equal(status.at(-1), "Mengirim 1/2");
  await run(["C"]);
  assert.deepEqual(jobs, [["B", "A"], ["C"]]);
});

test("D11_H menolak model lain dan tidak mengulang otomatis setelah putus", async () => {
  let modelId = 2304;
  let attempts = 0;
  let disconnected = 0;
  const run = () =>
    printLabels(
      {
        async identify() {
          return { modelId };
        },
        async disconnect() {
          disconnected++;
        },
        async printBatch() {
          attempts++;
          throw new Error("Koneksi putus");
        },
      },
      ["A", "B"],
      rolls[1],
      () => {},
    );
  await assert.rejects(run(), /D11_H/);
  assert.equal(attempts, 0);
  modelId = 528;
  await assert.rejects(run(), /Koneksi putus/);
  assert.equal(attempts, 1);
  assert.equal(disconnected, 2);
});
