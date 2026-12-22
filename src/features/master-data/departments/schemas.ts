import { z } from "zod";
import { optionalTextSchema, uppercaseCodeSchema } from "../shared/schemas";

export const departmentSchema = z.object({
    branchId: z.string().min(1, "Cabang wajib dipilih."),
    departmentCode: uppercaseCodeSchema("Kode departemen", 2, 10),
    name: z.string().trim().min(2, "Nama departemen wajib diisi."),
    description: optionalTextSchema,
});

export type DepartmentInput = z.infer<typeof departmentSchema>;