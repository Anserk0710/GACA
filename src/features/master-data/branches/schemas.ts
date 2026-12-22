import { z } from "zod";
import { optionalTextSchema, uppercaseCodeSchema, optionalPhoneSchema } from "../shared/schemas";

export const branchSchema = z.object({
    branchCode: uppercaseCodeSchema("Kode cabang", 2, 5),
    name: z.string().trim().min(2, "Nama cabang wajib diisi."),
    address: optionalTextSchema,
    city: optionalTextSchema,
    province: optionalTextSchema,
    phone: optionalPhoneSchema,
});

export type BranchInput = z.infer<typeof branchSchema>;