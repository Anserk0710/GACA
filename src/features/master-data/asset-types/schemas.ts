import { z } from "zod";

import { optionalTextSchema, uppercaseCodeSchema, } from "@/features/master-data/shared/schemas";

export const assetTypeSchema = z.object({
    categoryId: z.string().min(1, "Kategori aset wajib dipilih."),
    typeCode: uppercaseCodeSchema("Kode tipe", 2, 8),
    name: z.string().trim().min(2, "Nama tipe aset wajib diisi."),
    description: optionalTextSchema,
});

export type AssetTypeInput = z.infer<typeof assetTypeSchema>;