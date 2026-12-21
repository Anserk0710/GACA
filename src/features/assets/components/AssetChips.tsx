import { Tag } from "antd";

import type { AssetCondition, AssetStatus } from "@/generated/prisma/client";
import {
  formatAssetCondition,
  formatAssetStatus,
} from "@/features/assets/utils/asset-labels";

export function AssetStatusChip({ status }: { status: AssetStatus }) {
  const color =
    status === "AVAILABLE"
      ? "success"
      : status === "IN_USE" || status === "IN_TRANSFER"
        ? "processing"
        : status === "UNDER_MAINTENANCE"
          ? "warning"
          : status === "BROKEN" || status === "LOST" || status === "DISPOSED"
            ? "error"
            : "default";

  return <Tag color={color}>{formatAssetStatus(status)}</Tag>;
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
        ? "processing"
        : condition === "NEED_REPAIR"
          ? "warning"
          : "error";

  return <Tag color={color}>{formatAssetCondition(condition)}</Tag>;
}
