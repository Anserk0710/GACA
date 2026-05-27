import { z } from "zod";
import { optionalTextSchema, uppercaseCodeSchema } from "../shared/schemas";

export const locationSchema = z.object({
    branchId: z.string().min(1, "Cabang Wajib Dipilih"),
    locationCode: uppercaseCodeSchema("Kode Lokasi", 2, 10),
    name: z.string().trim().min(2, "Nama Lokasi Wajib Diisi"),
    floor: optionalTextSchema,
    room: optionalTextSchema,
    description: optionalTextSchema,
})

export type LocationInput = z.infer<typeof locationSchema>