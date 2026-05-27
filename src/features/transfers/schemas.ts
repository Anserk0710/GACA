import { z } from "zod";

import { TransferStatus } from "@/generated/prisma/client";

export const transferStatusValues = [
  "REQUESTED",
  "UNDER_REVIEW",
  "REVISION_REQUESTED",
  "APPROVED",
  "REJECTED",
  "RELEASED",
  "RECEIVED",
  "COMPLETED",
  "CANCELLED",
] as const;

export const activeTransferStatuses: TransferStatus[] = [
  "REQUESTED",
  "UNDER_REVIEW",
  "REVISION_REQUESTED",
  "APPROVED",
  "RELEASED",
  "RECEIVED",
];

export const transferableAssetStatuses = ["AVAILABLE", "IN_USE"] as const;

export const transferStatusSchema = z.enum(transferStatusValues);

export const nullableTextSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((value) => {
    if (typeof value !== "string") return null;

    const trimmed = value.trim();

    return trimmed.length > 0 ? trimmed : null;
  });

export const requiredIdSchema = z.string().trim().min(1, "Wajib diisi");

export const transferListQuerySchema = z.object({
  page: z.coerce.number().int().min(0).default(0),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  search: z
    .string()
    .optional()
    .transform((value) => value?.trim() ?? ""),
  orderBy: z.string().optional(),
  order: z.enum(["asc", "desc"]).default("desc"),
  status: z
    .union([transferStatusSchema, z.literal(""), z.null(), z.undefined()])
    .transform((value) => (value ? (value as TransferStatus) : null)),
});

export type TransferListQueryInput = z.input<typeof transferListQuerySchema>;
export type TransferListQueryData = z.output<typeof transferListQuerySchema>;

export const createTransferSchema = z.object({
  assetId: requiredIdSchema,
  toBranchId: requiredIdSchema,
  toDepartmentId: nullableTextSchema,
  toLocationId: nullableTextSchema,
  toPicEmployeeId: nullableTextSchema,
  reason: z
    .string()
    .trim()
    .min(5, "Alasan transfer minimal 5 karakter"),
});

export type CreateTransferInput = z.input<typeof createTransferSchema>;
export type CreateTransferData = z.output<typeof createTransferSchema>;

export const transferReviewSchema = z.object({
  notes: nullableTextSchema,
});

export type TransferReviewInput = z.input<typeof transferReviewSchema>;
export type TransferReviewData = z.output<typeof transferReviewSchema>;

export const transferRejectSchema = z.object({
  rejectReason: z
    .string()
    .trim()
    .min(5, "Alasan reject minimal 5 karakter"),
});

export type TransferRejectInput = z.input<typeof transferRejectSchema>;
export type TransferRejectData = z.output<typeof transferRejectSchema>;

export const transferRevisionSchema = z.object({
  revisionNotes: z
    .string()
    .trim()
    .min(5, "Catatan revisi minimal 5 karakter"),
});

export type TransferRevisionInput = z.input<typeof transferRevisionSchema>;
export type TransferRevisionData = z.output<typeof transferRevisionSchema>;

export const transferSignatureSchema = z.object({
  signerName: z
    .string()
    .trim()
    .min(2, "Nama penanda tangan wajib diisi"),
  signerTitle: nullableTextSchema,
  signatureImageUrl: z
    .string()
    .trim()
    .min(20, "Tanda tangan wajib diisi")
    .refine((value) => value.startsWith("data:image/png;base64,"), {
      message: "Format tanda tangan tidak valid",
    }),
});

export type TransferSignatureInput = z.input<typeof transferSignatureSchema>;
export type TransferSignatureData = z.output<typeof transferSignatureSchema>;

export const transferStatusOptions: {
  value: TransferStatus;
  label: string;
}[] = [
  { value: "REQUESTED", label: "Permintaan Transfer" },
  { value: "UNDER_REVIEW", label: "Dalam Review" },
  { value: "REVISION_REQUESTED", label: "Permintaan Revisi" },
  { value: "APPROVED", label: "Disetujui" },
  { value: "REJECTED", label: "Ditolak" },
  { value: "RELEASED", label: "Direlease" },
  { value: "RECEIVED", label: "Diterima" },
  { value: "COMPLETED", label: "Selesai" },
  { value: "CANCELLED", label: "Dibatalkan" },
];