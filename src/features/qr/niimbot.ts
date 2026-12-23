import type { BatchAssetQrLabel } from "./actions";

// D11_H, registry v2.7.0 — https://github.com/iscarelli/niimbot-web-bluetooth
const model = {
  name_prefixes: ["D11"],
  task: "v4",
  density: 3,
  label_type: 1,
  speed: 1,
};

export const rolls = [
  { label: "15 × 30 mm", w_px: 144, h_px: 354 },
  { label: "12 × 22 mm", w_px: 142, h_px: 260, offset_y_px: -6 },
  { label: "12 × 40 mm", w_px: 142, h_px: 472 },
  { label: "15 × 40 mm", w_px: 144, h_px: 472 },
  { label: "15 × 50 mm", w_px: 144, h_px: 591 },
];

type Size = (typeof rolls)[number];
export type Label = Pick<
  BatchAssetQrLabel,
  "assetCode" | "assetName" | "departmentName"
>;

export function renderLabel(label: Label, svg: SVGSVGElement, size: Size) {
  const modules = svg.viewBox.baseVal.width;
  const path = svg.querySelector("path:last-of-type")?.getAttribute("d");
  // Keep four blank modules on each edge and draw only whole printer dots.
  const scale = Math.floor(size.w_px / (modules + 8));
  if (!path || !modules || scale < 2)
    throw new Error("QR belum siap atau terlalu padat untuk D11_H.");

  const canvas = document.createElement("canvas");
  canvas.width = size.w_px;
  canvas.height = size.h_px;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser gagal menyiapkan gambar label.");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = "black";
  const margin = Math.floor((canvas.width - modules * scale) / 2);
  ctx.save();
  ctx.translate(margin + 6, margin);
  ctx.scale(scale, scale);
  ctx.fill(new Path2D(path));
  ctx.restore();

  const x = canvas.width + 6;
  const width = canvas.height - x - 10;
  ctx.textBaseline = "middle";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText(label.assetCode, x, 36, width);
  const line = (text: string, y: number) => {
    let value = text;
    while (value && ctx.measureText(value).width > width) {
      value = value.slice(0, -2) + "…";
    }
    ctx.fillText(value, x, y, width);
  };
  ctx.font = "bold 20px sans-serif";
  line(label.assetName, 74);
  ctx.font = "18px sans-serif";
  line(label.departmentName ?? "", 106);
  return canvas.toDataURL();
}

type Driver = {
  identify(config: typeof model): Promise<{ modelId: number | null }>;
  disconnect(): Promise<void>;
  printBatch(
    urls: string[],
    options: {
      model: typeof model;
      size: Size & { dpi: number };
      onProgress: (status: string) => void;
    },
  ): Promise<void>;
};

declare global {
  interface Window {
    Niimbot?: Driver;
  }
}

let printing = false;

export async function printLabels(
  driver: Driver,
  images: string[],
  size: Size,
  progress: (value: string) => void,
) {
  if (printing) throw new Error("Pencetakan lain masih berlangsung.");
  if (!images.length) throw new Error("Tidak ada label untuk dicetak.");
  printing = true;
  try {
    const printer = await driver.identify(model);
    if (printer.modelId !== 528)
      throw new Error("Pilih printer NIIMBOT D11_H.");
    progress("Menyiapkan printer…");
    await driver.printBatch(images, {
      model,
      size: { ...size, dpi: 300 },
      onProgress(status) {
        const page = /^label (\d+\/\d+): sending/.exec(status);
        if (page) progress("Mengirim " + page[1]);
      },
    });
  } catch (error) {
    await driver.disconnect();
    throw error;
  } finally {
    printing = false;
  }
}
