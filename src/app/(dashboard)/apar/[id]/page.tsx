import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth/require-permission";
import { hasPermission } from "@/features/auth/permissions";
import { getUnit } from "@/features/apar/data";
import { today } from "@/features/apar/model";
import { AparDetail } from "@/features/apar/AparDetail";

export default async function AparUnitPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ inspect?: string; edit?: string; tab?: string }>;
}) {
  const { user } = await requirePermission("apar_view");
  const { id } = await params;
  const query = await searchParams;
  const day = today();
  const detail = await getUnit(user, id, day);
  if (!detail) notFound();
  return (
    <AparDetail
      key={id}
      detail={detail}
      day={day}
      canInspect={hasPermission(user.role, "apar_inspect")}
      canManage={hasPermission(user.role, "assets_manage")}
      internal={hasPermission(user.role, "assets_view_all")}
      name={user.name ?? ""}
      inspect={query.inspect === "1"}
      edit={query.edit === "1"}
      tab={query.tab}
    />
  );
}
