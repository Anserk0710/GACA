// src/components/datagrid/DataGridToolbar.tsx
"use client";

import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";

type DataGridToolbarProps = {
  search: string;
  addLabel: string;
  canAdd: boolean;
  onSearchChange: (value: string) => void;
  onAddClick: () => void;
};

export function DataGridToolbar({
  search,
  addLabel,
  canAdd = true,
  onSearchChange,
  onAddClick,
}: DataGridToolbarProps) {
  return (
    <Box
      sx={{
        p: 2,
        display: "flex",
        gap: 2,
        justifyContent: "space-between",
        alignItems: { xs: "stretch", sm: "center" },
        flexDirection: { xs: "column", sm: "row" },
      }}
    >
      <TextField
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Cari data..."
        size="small"
        sx={{ width: { xs: "100%", sm: 320 } }}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          },
        }}
      />

      {canAdd ? (
        <Button variant="contained" startIcon={<AddIcon />} onClick={onAddClick}>
          {addLabel}
        </Button>
      ) : null}
    </Box>
  );
}
