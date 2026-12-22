import dayjs from "dayjs";
import "dayjs/locale/id";
import { z } from "zod";

export const parts = {
  bodyCondition: "Tabung",
  hoseCondition: "Selang",
  leverCondition: "Tuas",
  bracketCondition: "Breket",
};
export const keys = Object.keys(parts) as (keyof typeof parts)[];
export const conditions = ["Baik", "Tidak Baik", "Tidak Berlaku"] as const;
const condition = z.enum(conditions, {
  error: "Lengkapi kondisi keempat komponen.",
});
const coordinate = z.number().int().min(0).max(1000);
export const signatureSchema = z
  .array(
    z
      .array(z.tuple([coordinate, coordinate]))
      .min(2)
      .max(4096),
  )
  .min(1)
  .max(80)
  .refine(
    (lines) =>
      lines.some((line) =>
        line.some(([x, y]) => x !== line[0][0] || y !== line[0][1]),
      ),
    "Paraf wajib diisi.",
  );

export function today(date = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Makassar" }).format(
    date,
  );
}
export const dateText = (date?: Date | null) =>
  date?.toISOString().slice(0, 10) ?? "";
export const displayDate = (date: string) =>
  date ? dayjs(date).locale("id").format("DD MMM YYYY") : "Belum diisi";
export const nextMonth = (date: string) =>
  dayjs(date).add(1, "month").format("YYYY-MM-DD");
export const months = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
export function annualCard<T extends { date: string }>(
  history: T[],
  year: string,
) {
  return months.map((month, i) => ({
    month,
    records: history.filter((item) =>
      item.date.startsWith(year + "-" + String(i + 1).padStart(2, "0") + "-"),
    ),
  }));
}
export const hasIssue = (
  input: Partial<Record<keyof typeof parts, string | null>>,
) => keys.some((key) => input[key] === "Tidak Baik");
export const checksSchema = z
  .object({
    bodyCondition: condition,
    hoseCondition: condition,
    leverCondition: condition,
    bracketCondition: condition,
  })
  .refine((data) => keys.some((key) => data[key] !== "Tidak Berlaku"), {
    message: "Nilai setidaknya satu komponen APAR.",
  });
export const inspectionSchema = checksSchema
  .safeExtend({
    assetId: z.string().min(1),
    date: z.iso
      .date()
      .refine(
        (d) => d <= today() && d >= "1000-01-01",
        "Tanggal pemeriksaan tidak valid atau belum tiba.",
      ),
    notes: z.string().trim().max(191).default(""),
    signature: signatureSchema,
  })
  .refine((data) => !hasIssue(data) || !!data.notes, {
    path: ["notes"],
    message: "Keterangan wajib diisi jika ada komponen tidak baik.",
  });
const validDate = z.iso
  .date()
  .refine((d) => d >= "1000-01-01", "Tanggal tidak valid.");
const text = z.string().trim().min(1, "Lengkapi semua kolom wajib.").max(191);
export const detailSchema = z
  .object({
    assetId: text.optional(),
    updatedAt: z.iso.datetime().optional(),
    name: text.optional(),
    currentBranchId: text.optional(),
    currentLocationId: text.optional(),
    currentPicEmployeeId: text.optional(),
    serialNumber: z.string().trim().max(191).optional(),
    mediaType: text,
    capacity: text,
    placement: text,
    expiryDate: validDate,
    nextInspectionDate: validDate,
  })
  .refine((d) => d.assetId || d.currentLocationId, "Lokasi harus dipilih.");
export const statusNames = {
  all: "Total APAR",
  soon: "Jadwal terdekat",
  late: "Inspeksi terlambat",
  expired: "Kedaluwarsa",
  open: "Temuan terbuka",
  incomplete: "Data belum lengkap",
};
export type Filter = keyof typeof statusNames;
export function flags(
  unit: { next: string; expiry: string; complete: boolean; open: number },
  day: string,
) {
  return {
    all: true,
    soon:
      !!unit.next &&
      unit.next >= day &&
      unit.next <= dayjs(day).add(7, "day").format("YYYY-MM-DD"),
    late: !!unit.next && unit.next < day,
    expired: !!unit.expiry && unit.expiry < day,
    open: unit.open > 0,
    incomplete: !unit.complete,
  };
}
