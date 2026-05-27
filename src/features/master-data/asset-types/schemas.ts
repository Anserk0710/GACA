import { z } from "zod";

import { optionalTextSchema, uppercaseCodeSchema, } from "@/features/master-data/shared/schemas";

export const assetTypeSchema = z.object({
    categoryId: z.string().min(1, "Kategori Wajib Dipilih"),
    typeCode: uppercaseCodeSchema("Kode Type", 2, 8),
    name: z.string().trim().min(2, "Nama Type Asset Wajib Diisi"),
    description: optionalTextSchema,
});

export type AssetTypeInput = z.infer<typeof assetTypeSchema>;