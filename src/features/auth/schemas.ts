import { z } from "zod";

export const loginSchema = z.object({
    email: z.string().email("Format Email Tidak Valid"),
    password: z.string().min(8, "Password Minimal 8 Karakter")
});

export type LoginInput = z.infer<typeof loginSchema>;