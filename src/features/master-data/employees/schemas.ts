import { z } from "zod";

import { optionalEmailSchema, optionalTextSchema } from "@/features/master-data/shared/schemas";

export const employeeSchema = z.object({
    employeeNumber: optionalTextSchema,
    name: z.string().trim().min(2, "Nama Karyawan Wajib Diisi"),
    email: optionalEmailSchema,
    phone: optionalTextSchema,
    jobTitle: optionalTextSchema,
    branchId: z.string().min(1, "Cabang Wajib Dipilih"),
    departmentId: optionalTextSchema,
    locationId: optionalTextSchema,
    userId: optionalTextSchema,
});

export type EmployeeInput = z.infer<typeof employeeSchema>;