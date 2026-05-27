import Chip from "@mui/material/Chip";

import type { AssetCondition, AssetStatus } from "@/generated/prisma/client";
import {
  formatAssetCondition,
  formatAssetStatus,
} from "@/features/assets/utils/asset-labels";

export function AssetStatusChip({ status }: { status: AssetStatus }) {
  const color =
    status === "AVAILABLE"
      ? "success"
      : status === "IN_USE"
        ? "primary"
        : status === "IN_TRANSFER"
          ? "info"
          : status === "UNDER_MAINTENANCE"
            ? "warning"
            : status === "BROKEN" || status === "LOST" || status === "DISPOSED"
              ? "error"
              : "default";

  return (
    <Chip
      label={formatAssetStatus(status)}
      size="small"
      color={color}
      variant={status === "ARCHIVED" || status === "DRAFT" ? "outlined" : "filled"}
    />
  );
}

export function AssetConditionChip({
  condition,
}: {
  condition: AssetCondition;
}) {
  const color =
    condition === "GOOD"
      ? "success"
      : condition === "FAIR"
        ? "info"
        : condition === "NEED_REPAIR"
          ? "warning"
          : "error";

  return (
    <Chip
      label={formatAssetCondition(condition)}
      size="small"
      color={color}
      variant={condition === "FAIR" ? "outlined" : "filled"}
    />
  );
}