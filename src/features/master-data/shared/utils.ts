import { ZodError } from "zod";
import { Prisma } from "@/generated/prisma/client";
import type { DataGridQuery, SortDirection } from "@/types/datagrid";
import { dataGridQuerySchema } from "@/features/master-data/shared/schemas";

export function parseDataGridQuery(query: DataGridQuery) {
  return dataGridQuerySchema.parse(query);
}

export function getPagination(query: DataGridQuery) {
  const parsed = parseDataGridQuery(query);

  return {
    ...parsed,
    skip: parsed.page * parsed.pageSize,
    take: parsed.pageSize,
  };
}

export function getSafeOrderBy(
  orderBy: string | undefined,
  order: SortDirection,
  allowedFields: readonly string[],
  fallbackField: string,
) {
  const field =
    orderBy && allowedFields.includes(orderBy) ? orderBy : fallbackField;

  return {
    [field]: order,
  };
}

export function getActionErrorMessage(error: unknown) {
  if (error instanceof ZodError) {
    return error.issues[0]?.message ?? "Data yang dimasukkan tidak valid.";
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    return "Data duplikat. Kode, email, nomor seri, atau data unik lain sudah digunakan.";
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  ) {
    return "Data tidak ditemukan atau sudah berubah. Muat ulang sebelum menyimpan.";
  }

  if (error instanceof Error) {
    const messageMap: Record<string, string> = {
      UNAUTHORIZED: "Anda harus masuk terlebih dahulu.",
      FORBIDDEN: "Anda tidak memiliki izin untuk aksi ini.",
      PASSWORD_REQUIRED: "Kata sandi wajib diisi saat membuat pengguna baru.",
      CANNOT_DEACTIVATE_SELF: "Peran dan status akun sendiri tidak dapat diubah.",
      STALE_EDIT: "Data sudah berubah. Muat ulang sebelum menyimpan.",
      REGISTERED_APAR: "Kategori APAR terdaftar tidak dapat diubah.",
      TYPE_IN_USE: "Tipe masih dipakai aset. Kategori tidak dapat diubah.",

      BRANCH_NOT_FOUND: "Cabang tidak ditemukan atau tidak aktif.",
      DEPARTMENT_NOT_MATCH_BRANCH:
        "Departemen tidak ditemukan atau tidak sesuai dengan cabang yang dipilih.",
      LOCATION_NOT_MATCH_BRANCH:
        "Lokasi tidak ditemukan atau tidak sesuai dengan cabang yang dipilih.",
      USER_NOT_FOUND: "Pengguna tidak ditemukan atau tidak aktif.",
      CATEGORY_NOT_FOUND: "Kategori aset tidak ditemukan atau tidak aktif.",

      ASSET_NOT_FOUND: "Aset tidak ditemukan.",
      INVALID_APAR_SCHEDULE: "Jadwal tidak boleh mendahului inspeksi terakhir.",
      INVALID_ASSET_STATUS: "Status aset tidak tersedia.",
      TYPE_NOT_FOUND: "Tipe aset tidak ditemukan atau tidak aktif.",
      TYPE_NOT_MATCH_CATEGORY:
        "Tipe aset tidak sesuai dengan kategori yang dipilih.",
      PIC_NOT_FOUND: "PIC/Karyawan tidak ditemukan atau tidak aktif.",
      PIC_NOT_MATCH_BRANCH:
        "PIC/Karyawan tidak sesuai dengan cabang yang dipilih.",
      INVALID_ASSET_CODE_SOURCE:
        "Cabang, kategori, atau tipe aset belum valid untuk membuat kode aset.",

      FILE_REQUIRED: "Berkas wajib dipilih.",
      INVALID_FILE: "Berkas tidak valid.",
      FILE_TOO_LARGE: "Ukuran berkas terlalu besar.",
      FILE_TYPE_NOT_ALLOWED: "Tipe berkas tidak diizinkan.",
      PHOTO_NOT_FOUND: "Foto aset tidak ditemukan.",
      DOCUMENT_NOT_FOUND: "Dokumen aset tidak ditemukan.",
      QR_NOT_FOUND: "Kode QR aset tidak ditemukan.",
      QR_PUBLIC_URL_INVALID: "Konfigurasi NEXT_PUBLIC_APP_URL untuk label QR tidak valid.",
      QR_INVALID: "Kode QR tidak valid.",
      QR_TOKEN_REQUIRED: "Token kode QR wajib diisi.",
    };

    if (messageMap[error.message]) {
      return messageMap[error.message];
    }
  }

  return "Terjadi kesalahan. Silakan coba lagi.";
}