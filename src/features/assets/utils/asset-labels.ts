import type { AssetCondition, AssetStatus } from "@/generated/prisma/client";

export const assetStatusLabels = {
  DRAFT: "Draft",
  AVAILABLE: "Tersedia",
  IN_USE: "Dipakai",
  IN_TRANSFER: "Serah terima (lama)",
  UNDER_MAINTENANCE: "Dalam Perawatan",
  BROKEN: "Rusak",
  LOST: "Hilang",
  DISPOSED: "Dihapuskan",
  ARCHIVED: "Diarsipkan",
} as const satisfies Record<AssetStatus, string>;

export const assetConditionLabels = {
  GOOD: "Baik",
  FAIR: "Cukup",
  NEED_REPAIR: "Perlu Perbaikan",
  BROKEN: "Rusak",
  LOST: "Hilang",
} as const satisfies Record<AssetCondition, string>;

export function formatAssetStatus(status: AssetStatus | string | null | undefined) {
  if (!status) return "-";

  return assetStatusLabels[status as AssetStatus] ?? status;
}

export function formatAssetCondition(
  condition: AssetCondition | string | null | undefined,
) {
  if (!condition) return "-";

  return assetConditionLabels[condition as AssetCondition] ?? condition;
}