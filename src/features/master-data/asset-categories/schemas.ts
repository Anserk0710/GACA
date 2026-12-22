import { z } from "zod";

import { optionalTextSchema, uppercaseCodeSchema } from "../shared/schemas";

export const assetCategorySchema = z.object({
    categoryCode: uppercaseCodeSchema("Kode kategori", 2, 5),
    name: z.string().trim().min(2, "Nama kategori wajib diisi."),
    description: optionalTextSchema,
});

export type AssetCategoryInput = z.infer<typeof assetCategorySchema>;