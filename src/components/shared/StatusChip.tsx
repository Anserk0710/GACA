import { Tag } from "antd";
export function StatusChip({ active }: { active: boolean }) {
  return (
    <Tag color={active ? "success" : "default"}>
      {active ? "Aktif" : "Nonaktif"}
    </Tag>
  );
}
