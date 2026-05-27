import Chip from "@mui/material/Chip";

import type { TransferStatus } from "@/generated/prisma/client";

const transferStatusLabel: Record<TransferStatus, string> = {
    REQUESTED: "Permintaan Transfer",
    UNDER_REVIEW: "Dalam Review",
    REVISION_REQUESTED: "Permintaan Revisi",
    APPROVED: "Disetujui",
    REJECTED: "Ditolak",
    RELEASED: "Dikeluarkan",
    RECEIVED: "Diterima",
    COMPLETED: "Selesai",
    CANCELLED: "Dibatalkan",
};

export function TransferStatusChip({ status }: { status: TransferStatus }) {
    const color =
        status === "REQUESTED"
            ? "success"
            : status === "APPROVED" || status === "RELEASED" || status === "RECEIVED"
                ? "primary"
                : status === "UNDER_REVIEW"
                    ? "info"
                    : status === "REVISION_REQUESTED"
                        ? "warning"
                        : status === "REJECTED" || status === "CANCELLED"
                        ? "error"
                        : "default";

    return (
        <Chip
            size="small"
            label={transferStatusLabel[status]}
            color={color}
            variant={status === "REQUESTED" ? "outlined" : "filled"}
        />
    );
}