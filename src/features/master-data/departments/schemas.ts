import { z } from "zod";
import { optionalTextSchema, uppercaseCodeSchema } from "../shared/schemas";

export const departmentSchema = z.object({
    branchId: z.string().min(1, "Cabang Wajib Dipilih"),
    departmentCode: uppercaseCodeSchema("Kode Departemen", 2, 10),
    name: z.string().trim().min(2, "Nama Departemen Wajib Diisi"),
    description: optionalTextSchema,
});

export type DepartmentInput = z.infer<typeof departmentSchema>;