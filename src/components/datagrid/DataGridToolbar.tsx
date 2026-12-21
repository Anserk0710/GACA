// src/components/datagrid/DataGridToolbar.tsx
"use client";
import { Button, Input } from "antd";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlass";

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
    <div className="toolbar">
      <Input
        className="search"
        allowClear
        aria-label="Cari data"
        placeholder="Cari data"
        prefix={<MagnifyingGlassIcon size={18} />}
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      {canAdd && (
        <Button
          type="primary"
          icon={<PlusIcon size={18} />}
          onClick={onAddClick}
        >
          {addLabel}
        </Button>
      )}
    </div>
  );
}
