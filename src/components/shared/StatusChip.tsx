import Chip from "@mui/material/Chip";

type StatusChipProps = {
    active: boolean;
};

export function StatusChip({ active }: StatusChipProps) {
    return (
        <Chip
            label={active ? "Aktif" : "Nonaktif"}
            color={active ? "success" : "default"}
            size="small"
            variant={active ? "filled" : "outlined"}
        />
    );
}