import { z } from "zod";

export const dataGridQuerySchema = z.object({
    page: z.coerce.number().int().min(0).default(0),
    pageSize: z.coerce.number().int().min(1).max(100).default(10),
    search: z
        .string()
        .optional()
        .transform((value) => value?.trim() ?? ""),
    orderBy: z.string().optional(),
    order: z.enum(["asc", "desc"]).default("asc"),
});

export function uppercaseCodeSchema(label: string, min = 2, max = 10) {
    return z
        .string()
        .trim()
        .min(min, `${label} minimal ${min} karakter.`)
        .max(max, `${label} maksimal ${max} karakter.`)
        .regex(/^[A-Z0-9_-]+$/i, `${label} hanya boleh berisi huruf, angka, garis bawah (_), atau tanda hubung (-).`)
        .transform((value) => value.toUpperCase());
}

export const optionalTextSchema = z
    .union([z.string(), z.null(), z.undefined()])
    .transform((value) => {
        if (typeof value !== "string") return null;

        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : null;
    });

export const optionalEmailSchema = z
    .union([z.string(), z.null(), z.undefined()])
    .transform((value) => {
        if (typeof value !== "string") return null;

        const trimmed = value.trim().toLowerCase();
        return trimmed.length > 0 ? trimmed : null;
    })
    .refine((value) => value === null || z.string().email().safeParse(value).success, {
        message: "Format email tidak valid",
    });

export const optionalPhoneSchema = z
    .union([z.string(), z.null(), z.undefined()])
    .transform((value) => {
        if (typeof value !== "string") return null;

        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : null;
    })
    .refine((value) => value === null || /^\+?[0-9\s-]+$/.test(value), {
        message: "Format nomor telepon tidak valid",
    });