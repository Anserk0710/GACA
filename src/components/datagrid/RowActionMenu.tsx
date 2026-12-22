"use client";
import { Button, Dropdown } from "antd";
import { DotsThreeVerticalIcon } from "@phosphor-icons/react/dist/csr/DotsThreeVertical";
import { PencilSimpleIcon } from "@phosphor-icons/react/dist/csr/PencilSimple";
import { ProhibitIcon } from "@phosphor-icons/react/dist/csr/Prohibit";
export function RowActionMenu<T>({
  row,
  onEdit,
  onDeactivate,
}: {
  row: T;
  onEdit: (row: T) => void;
  onDeactivate?: (row: T) => void;
}) {
  return (
    <Dropdown
      trigger={["click"]}
      menu={{
        items: [
          {
            key: "edit",
            label: "Edit",
            icon: <PencilSimpleIcon size={18} />,
            onClick: () => onEdit(row),
          },
          {
            key: "disable",
            label: "Nonaktifkan",
            disabled: !onDeactivate,
            danger: true,
            icon: <ProhibitIcon size={18} />,
            onClick: () => onDeactivate?.(row),
          },
        ],
      }}
    >
      <Button
        type="text"
        aria-label="Aksi baris"
        icon={<DotsThreeVerticalIcon size={20} weight="bold" />}
      />
    </Dropdown>
  );
}
