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
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    return "Data duplikat. Kode, email, nomor serial, atau data unik lain sudah digunakan.";
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  ) {
    return "Data tidak ditemukan atau sudah berubah.";
  }

  if (error instanceof Error) {
    const messageMap: Record<string, string> = {
      UNAUTHORIZED: "Anda harus login terlebih dahulu.",
      FORBIDDEN: "Anda tidak memiliki permission untuk aksi ini.",
      PASSWORD_REQUIRED: "Password wajib diisi saat membuat user baru.",
      CANNOT_DEACTIVATE_SELF:
        "Anda tidak bisa menonaktifkan akun yang sedang digunakan.",

      BRANCH_NOT_FOUND: "Cabang tidak ditemukan atau tidak aktif.",
      DEPARTMENT_NOT_MATCH_BRANCH:
        "Department tidak ditemukan atau tidak sesuai dengan cabang yang dipilih.",
      LOCATION_NOT_MATCH_BRANCH:
        "Lokasi tidak ditemukan atau tidak sesuai dengan cabang yang dipilih.",
      USER_NOT_FOUND: "User login tidak ditemukan atau tidak aktif.",
      CATEGORY_NOT_FOUND: "Kategori asset tidak ditemukan atau tidak aktif.",

      ASSET_NOT_FOUND: "Asset tidak ditemukan.",
      TYPE_NOT_FOUND: "Type asset tidak ditemukan atau tidak aktif.",
      TYPE_NOT_MATCH_CATEGORY:
        "Type asset tidak sesuai dengan kategori yang dipilih.",
      PIC_NOT_FOUND: "PIC/Karyawan tidak ditemukan atau tidak aktif.",
      PIC_NOT_MATCH_BRANCH:
        "PIC/Karyawan tidak sesuai dengan cabang yang dipilih.",
      INVALID_ASSET_CODE_SOURCE:
        "Cabang, kategori, atau type asset belum valid untuk generate kode asset.",

      FILE_REQUIRED: "File wajib dipilih.",
      INVALID_FILE: "File tidak valid.",
      FILE_TOO_LARGE: "Ukuran file terlalu besar.",
      FILE_TYPE_NOT_ALLOWED: "Tipe file tidak diizinkan.",
      PHOTO_NOT_FOUND: "Foto asset tidak ditemukan.",
      DOCUMENT_NOT_FOUND: "Dokumen asset tidak ditemukan.",
      QR_NOT_FOUND: "QR code asset tidak ditemukan.",
      QR_INVALID: "QR code tidak valid.",
      QR_TOKEN_REQUIRED: "Token QR code wajib diisi.",

      PUBLIC_DOCUMENT_NOT_FOUND: "Dokumen publik tidak ditemukan.",
      PUBLIC_DOCUMENT_REVOKED: "Dokumen publik telah dinonaktifkan.",
      PUBLIC_DOCUMENT_NOT_READY: "Dokumen publik belum tersedia.",
      PUBLIC_DOCUMENT_TOKEN_REQUIRED: "Token dokumen publik wajib tersedia.",

      TRANSFER_NOT_FOUND: "Transfer tidak ditemukan.",
      TRANSFER_ASSET_NOT_FOUND: "Asset tidak ditemukan atau tidak aktif.",
      TRANSFER_ASSET_NOT_ALLOWED: "Status asset tidak boleh ditransfer.",
      TRANSFER_ACTIVE_EXISTS: "Asset masih memiliki transfer aktif.",
      TRANSFER_DESTINATION_REQUIRED: "Tujuan transfer wajib diisi.",
      TRANSFER_DESTINATION_INVALID: "Tujuan transfer tidak valid.",
      TRANSFER_DEPARTMENT_NOT_MATCH_BRANCH: "Department tujuan tidak sesuai dengan cabang tujuan.",
      TRANSFER_LOCATION_NOT_MATCH_BRANCH: "Lokasi tujuan tidak sesuai dengan cabang tujuan.",
      TRANSFER_PIC_NOT_MATCH_BRANCH: "PIC tujuan tidak sesuai dengan cabang tujuan.",
      TRANSFER_INVALID_STATUS: "Status transfer tidak valid untuk aksi ini.",
      TRANSFER_RELEASE_FORBIDDEN: "Asset hanya dapat direlease oleh SUPER_ADMIN, ADMIN_GA, dan PIC_ASSET.",
      TRANSFER_SIGNATURE_REQUIRED: "Tanda tangan wajib diisi.",
      TRANSFER_SIGNER_REQUIRED: "Nama penanda tangan wajib diisi.",
    };

    if (messageMap[error.message]) {
      return messageMap[error.message];
    }
  }

  return "Terjadi kesalahan. Silakan coba lagi.";
}