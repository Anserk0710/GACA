import { z } from "zod";
import { optionalTextSchema, uppercaseCodeSchema } from "../shared/schemas";

export const locationSchema = z.object({
    branchId: z.string().min(1, "Cabang wajib dipilih."),
    locationCode: uppercaseCodeSchema("Kode lokasi", 2, 10),
    name: z.string().trim().min(2, "Nama lokasi wajib diisi."),
    floor: optionalTextSchema,
    room: optionalTextSchema,
    description: optionalTextSchema,
})

export type LocationInput = z.infer<typeof locationSchema>