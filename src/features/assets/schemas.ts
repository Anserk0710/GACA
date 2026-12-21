import { z } from "zod";

import { AssetCondition, AssetStatus, DocumentType } from "@/generated/prisma/client";

const assetStatusValues = [
    "DRAFT",
    "AVAILABLE",
    "IN_USE",
    "IN_TRANSFER",
    "UNDER_MAINTENANCE",
    "BROKEN",
    "LOST",
    "DISPOSED",
    "ARCHIVED",
] as const;

const assetConditionValues = [
    "GOOD",
    "FAIR",
    "NEED_REPAIR",
    "BROKEN",
    "LOST",
] as const;

const assetDocumentTypeValues = [
    "PURCHASE_INVOICE",
    "WARRANTY",
    "ASSET_DOCUMENT",
    "OTHER",
]

export const assetStatusSchema = z.enum(assetStatusValues);
export const AssetConditionSchema = z.enum(assetConditionValues);
export const assetDocumentTypeSchema = z.enum(assetDocumentTypeValues);

export const nullableTextSchema = z
    .union([z.string(), z.null(), z.undefined()])
    .transform((value) => {
        if (typeof value !== "string") return null;

        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : null;
    });

export const requiredIdSchema = z.string().trim().min(1, "Field is required");

export const nullableDateStringSchema = z
    .union([z.string(), z.null(), z.undefined()])
    .transform((value) => {
        if (typeof value !== "string") return null;

        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : null;
    })
    .refine(
        (value) => {
            if (!value) return true;
            return !Number.isNaN(new Date(value).getTime());
        },
        { message: "Format tanggal tidak valid" },
    );

export const nullablePriceStringSchema = z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((value) => {
        if (value === null || value === undefined) return null;

        const stringValue = String(value).trim();
        return stringValue.length > 0 ? stringValue : null;
    })
    .refine(
        (value) => {
            if (!value) return true;
            return !Number.isNaN(Number(value)) && Number(value) >= 0;
        },
        { message: "Harga Pembelian harus berupa angka valid" },
    );

export const generateAssetCodeSchema = z.object({
    currentBranchId: requiredIdSchema,
    categoryId: requiredIdSchema,
    typeId: requiredIdSchema,
});

export type GenerateAssetCodeInput = z.input<typeof generateAssetCodeSchema>;

export const assetFormSchema = z.object({
    name: z.string().trim().min(2, "Nama asset harus diisi"),
    brand: nullableTextSchema,
    model: nullableTextSchema,
    serialNumber: nullableTextSchema,
    description: nullableTextSchema,

    status: assetStatusSchema.default("AVAILABLE"),
    condition: AssetConditionSchema.default("GOOD"),

    categoryId: requiredIdSchema,
    typeId: requiredIdSchema,
    currentBranchId: requiredIdSchema,
    currentDepartmentId: nullableTextSchema,
    currentLocationId: nullableTextSchema,
    currentPicEmployeeId: nullableTextSchema,

    purchaseDate: nullableDateStringSchema,
    supplierName: nullableTextSchema,
    invoiceNumber: nullableTextSchema,
    purchasePrice: nullablePriceStringSchema,
    currency: z
        .string()
        .trim()
        .min(3, "Currency minimal 3 karakter")
        .max(3, "Currency maksimal 3 karakter")
        .default("IDR")
        .transform((value) => value.toUpperCase()),
    warrantyStartDate: nullableDateStringSchema,
    warrantyEndDate: nullableDateStringSchema,
    purchaseNotes: nullableTextSchema
});

export type AssetFormInput = z.input<typeof assetFormSchema>;
export type AssetFormData = z.output<typeof assetFormSchema>;

export const assetDefaults: AssetFormInput = {
  name: "",
  brand: "",
  model: "",
  serialNumber: "",
  description: "",

  status: "AVAILABLE",
  condition: "GOOD",

  categoryId: "",
  typeId: "",
  currentBranchId: "",
  currentDepartmentId: "",
  currentLocationId: "",
  currentPicEmployeeId: "",

  purchaseDate: "",
  supplierName: "",
  invoiceNumber: "",
  purchasePrice: "",
  currency: "IDR",
  warrantyStartDate: "",
  warrantyEndDate: "",
  purchaseNotes: "",
};

export const assetListQuerySchema = z.object({
    page: z.coerce.number().int().min(0).default(0),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
    search: z
        .string()
        .optional()
        .transform((value) => value?.trim() ?? ""),
    orderBy: z.string().optional(),
    order: z.enum(["asc", "desc"]).default("asc"),

    branchId: nullableTextSchema,
    categoryId: nullableTextSchema,
    typeId: nullableTextSchema,
    status: z
        .union([assetStatusSchema, z.literal(""), z.null(), z.undefined()])
        .transform((value) => (value ? (value as AssetStatus) : null)),
    condition: z
        .union([AssetConditionSchema, z.literal(""), z.null(), z.undefined()])
        .transform((value) => (value ? (value as AssetCondition) : null)),
});

export type AssetListQueryInput = z.input<typeof assetListQuerySchema>;
export type AssetListQueryData = z.output<typeof assetListQuerySchema>;

export const uploadAssetDocumentSchema = z.object({
    title: z.string().trim().min(2, "Judul dokumen harus diisi"),
    documentType: assetDocumentTypeSchema.default("ASSET_DOCUMENT"),
    notes: nullableTextSchema,
});

export type UploadAssetDocumentInput = z.input<
    typeof uploadAssetDocumentSchema
>;

export const assetDocumentTypeOptions: {
    value: DocumentType;
    label: string;
}[] = [
    { value: "PURCHASE_INVOICE", label: "Invoice Pembelian" },
    { value: "WARRANTY", label: "Garansi" },
    { value: "ASSET_DOCUMENT", label: "Dokumen Asset" },
    { value: "OTHER", label: "Lainnya" },
];

export const assetStatusOptions: {
    value: AssetStatus;
    label: string;
}[] = [
    { value: "DRAFT", label: "Draft" },
    { value: "AVAILABLE", label: "Tersedia" },
    { value: "IN_USE", label: "Dipakai" },
    { value: "IN_TRANSFER", label: "Serah terima (lama)" },
    { value: "UNDER_MAINTENANCE", label: "Dalam Perawatan" },
    { value: "BROKEN", label: "Rusak" },
    { value: "LOST", label: "Hilang" },
    { value: "DISPOSED", label: "Dibuang" },
    { value: "ARCHIVED", label: "Diarsipkan" },
];

export const assetConditionOptions: {
    value: AssetCondition;
    label: string;
}[] = [
    { value: "GOOD", label: "Baik" },
    { value: "FAIR", label: "Cukup" },
    { value: "NEED_REPAIR", label: "Perlu Perbaikan" },
    { value: "BROKEN", label: "Rusak" },
    { value: "LOST", label: "Hilang" },
];