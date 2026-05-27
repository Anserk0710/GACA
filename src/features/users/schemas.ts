import { z } from "zod";

export const userSchema = z.object({
    name: z.string().trim().min(2, "Nama Wajib Diisi"),
    email: z.string().trim().email("Format Email Tidak Valid").transform((value) => value.toLowerCase()),
    password: z.string().trim().optional().transform((value) => {
        if (!value) return null;
        return value;
    })
    .refine((value) => value === null || value.length >= 8, {
        message: "Password minimal 8 karakter",
    }),
    role: z.enum([
        "SUPER_ADMIN",
        "ADMIN_GA",
        "MANAGER",
        "PIC_ASSET",
        "USER",
        "VIEWER",
    ]),
    status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]),
});

export type UserInput = z.infer<typeof userSchema>;