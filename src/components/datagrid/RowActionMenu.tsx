// src/components/datagrid/RowActionMenu.tsx
"use client";

import { useState } from "react";

import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import EditIcon from "@mui/icons-material/Edit";
import MoreVertIcon from "@mui/icons-material/MoreVert";

import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";

type RowActionMenuProps<T> = {
  row: T;
  onEdit: (row: T) => void;
  onDeactivate: (row: T) => void;
};

export function RowActionMenu<T>({
  row,
  onEdit,
  onDeactivate,
}: RowActionMenuProps<T>) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const open = Boolean(anchorEl);

  function handleClose() {
    setAnchorEl(null);
  }

  return (
    <>
      <IconButton size="small" onClick={(event) => setAnchorEl(event.currentTarget)} aria-label="Aksi baris">
        <MoreVertIcon fontSize="small" />
      </IconButton>

      <Menu anchorEl={anchorEl} open={open} onClose={handleClose}>
        <MenuItem
          onClick={() => {
            handleClose();
            onEdit(row);
          }}
        >
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>

        <MenuItem
          onClick={() => {
            handleClose();
            onDeactivate(row);
          }}
        >
          <ListItemIcon>
            <BlockOutlinedIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText>Nonaktifkan</ListItemText>
        </MenuItem>
      </Menu>
    </>
  );
}
