import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { attachmentLimitMiB } from "./schemas";

type Folder = keyof typeof attachmentLimitMiB;

export function assetFilePath(
  assetId: string,
  folder: Folder,
  storagePath: string,
) {
  const name = path.basename(storagePath);
  if (
    !/^[\w-]+$/.test(assetId) ||
    !/^[\w-]+(?:\.[\w-]+)?$/.test(name) ||
    storagePath !== `uploads/assets/${assetId}/${folder}/${name}`
  )
    throw new Error("INVALID_FILE");
  return path.join(process.cwd(), "storage", storagePath);
}

export function fileExtension(bytes: Buffer, mime: string, folder: Folder) {
  if (
    mime === "image/jpeg" &&
    bytes.subarray(0, 3).toString("hex") === "ffd8ff" &&
    bytes.subarray(-2).equals(Buffer.from([255, 217]))
  )
    return "jpg";
  if (
    mime === "image/png" &&
    bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" &&
    bytes.subarray(-8, -4).toString() === "IEND"
  )
    return "png";
  if (
    mime === "image/webp" &&
    folder === "photos" &&
    bytes.toString("latin1", 0, 4) === "RIFF" &&
    bytes.toString("latin1", 8, 12) === "WEBP"
  )
    return "webp";
  if (
    mime === "application/pdf" &&
    folder === "documents" &&
    bytes.toString("latin1", 0, 5) === "%PDF-" &&
    bytes.subarray(-1024).includes("%%EOF")
  )
    return "pdf";
  return null;
}

export async function saveAssetFile(
  assetId: string,
  folder: Folder,
  file: File,
) {
  if (file.size > attachmentLimitMiB[folder] * 1024 * 1024)
    throw new Error("FILE_TOO_LARGE");
  const bytes = Buffer.from(await file.arrayBuffer());
  const extension = fileExtension(bytes, file.type, folder);
  if (!extension) throw new Error("FILE_TYPE_NOT_ALLOWED");
  const storagePath = `uploads/assets/${assetId}/${folder}/${randomUUID()}.${extension}`;
  const target = assetFilePath(assetId, folder, storagePath);
  await mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
  await writeFile(target, bytes, { flag: "wx", mode: 0o600 });
  return {
    fileName: file.name
      .trim()
      .replace(/[^\w.-]+/g, "_")
      .slice(0, 191),
    mimeType: file.type,
    sizeBytes: file.size,
    storagePath,
  };
}

export async function removeAssetFile(
  assetId: string,
  folder: Folder,
  storagePath: string,
) {
  try {
    await rm(assetFilePath(assetId, folder, storagePath), { force: true });
  } catch (error) {
    console.error("Gagal menghapus lampiran aset", error);
  }
}
