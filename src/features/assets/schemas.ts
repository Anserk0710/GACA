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

export const requiredIdSchema = z.string().trim().min(1, "Wajib dipilih.");

export const nullableDateStringSchema = nullableTextSchema.pipe(
    z.iso.date("Gunakan tanggal valid YYYY-MM-DD.")
        .refine(value => value >= "1000-01-01", "Tanggal minimal 1000-01-01.")
        .nullable(),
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
            return /^\d{1,12}(\.\d{1,2})?$/.test(value);
        },
        { message: "Harga maksimal 12 digit dan 2 angka desimal." },
    );

export const generateAssetCodeSchema = z.object({
    currentBranchId: requiredIdSchema,
    categoryId: requiredIdSchema,
    typeId: requiredIdSchema,
});

export type GenerateAssetCodeInput = z.input<typeof generateAssetCodeSchema>;

export const assetFormSchema = z.object({
    name: z.string().trim().min(2, "Nama aset wajib diisi (minimal 2 karakter)."),
    brand: nullableTextSchema,
    model: nullableTextSchema,
    serialNumber: nullableTextSchema,
    quantity: z.union([z.number(), z.string().regex(/^\d+$/, "Isi jumlah unit.")])
        .transform(Number).pipe(z.int().min(1, "Minimal 1 unit.").max(2147483647)).default(1),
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
    depreciationRate: nullableTextSchema.refine(
        value => !value || (/^\d{1,3}(\.\d{1,2})?$/.test(value) && Number(value) <= 100),
        "Gunakan 0 sampai 100% dengan maksimal 2 angka desimal.",
    ),
    currency: z
        .string()
        .trim()
        .regex(/^[A-Za-z]{3}$/, "Kode mata uang harus terdiri dari 3 huruf (contoh: IDR).")
        .default("IDR")
        .transform((value) => value.toUpperCase()),
    warrantyStartDate: nullableDateStringSchema,
    warrantyEndDate: nullableDateStringSchema,
    purchaseNotes: nullableTextSchema
}).superRefine((data, ctx) => {
    if (data.warrantyStartDate && data.warrantyEndDate && data.warrantyStartDate > data.warrantyEndDate) {
        ctx.addIssue({ code: "custom", path: ["warrantyEndDate"], message: "Akhir garansi tidak boleh sebelum awal garansi." });
    }
    if (Number(data.depreciationRate) > 0) {
        if (!data.purchaseDate) ctx.addIssue({ code: "custom", path: ["purchaseDate"], message: "Isi tanggal pembelian untuk penyusutan." });
        if (!data.purchasePrice) ctx.addIssue({ code: "custom", path: ["purchasePrice"], message: "Isi harga per unit untuk penyusutan." });
    }
});

export type AssetFormInput = z.input<typeof assetFormSchema>;
export type AssetFormData = z.output<typeof assetFormSchema>;

export const assetDefaults: AssetFormInput = {
  name: "",
  brand: "",
  model: "",
  serialNumber: "",
  quantity: 1,
  depreciationRate: "",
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

export const NO_LOCATION = "unassigned";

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
    locationIds: z.array(z.string().trim().min(1)).default([]),
    categoryId: nullableTextSchema,
    typeId: nullableTextSchema,
    status: z
        .union([assetStatusSchema, z.literal(""), z.null(), z.undefined()])
        .transform((value) => (value ? (value as AssetStatus) : null)),
    condition: z
        .union([AssetConditionSchema, z.literal(""), z.null(), z.undefined()])
        .transform((value) => (value ? (value as AssetCondition) : null)),
    needsAttention: z
        .union([z.boolean(), z.literal("true"), z.literal("false"), z.literal("1"), z.literal("0")])
        .optional()
        .default(false)
        .transform((value) => value === true || value === "true" || value === "1"),
});

export const batchAssetIdsSchema = z.object({
    ids: z
        .array(z.string().trim().min(1))
        .min(1, "Pilih minimal 1 aset")
        .max(100, "Maksimal 100 aset per proses"),
});

export type AssetListQueryInput = z.input<typeof assetListQuerySchema>;
export type AssetListQueryData = z.output<typeof assetListQuerySchema>;

export const attachmentLimitMiB = { photos: 5, documents: 10 };

export const uploadAssetDocumentSchema = z.object({
    title: z.string().trim().min(2, "Judul dokumen wajib diisi."),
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
    { value: "PURCHASE_INVOICE", label: "Faktur Pembelian" },
    { value: "WARRANTY", label: "Garansi" },
    { value: "ASSET_DOCUMENT", label: "Dokumen Aset" },
    { value: "OTHER", label: "Lainnya" },
];

export const assetStatusOptions: {
    value: AssetStatus;
    label: string;
}[] = [
    { value: "DRAFT", label: "Draf" },
    { value: "AVAILABLE", label: "Tersedia" },
    { value: "IN_USE", label: "Dipakai" },
    { value: "IN_TRANSFER", label: "Serah terima (lama)" },
    { value: "UNDER_MAINTENANCE", label: "Dalam Perawatan" },
    { value: "BROKEN", label: "Rusak" },
    { value: "LOST", label: "Hilang" },
    { value: "DISPOSED", label: "Dihapuskan" },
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