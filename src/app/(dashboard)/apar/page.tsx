import { requirePermission } from "@/lib/auth/require-permission";
import { hasPermission } from "@/features/auth/permissions";
import { getAssetFormOptions } from "@/features/assets/options/actions";
import { listUnits } from "@/features/apar/data";
import { today } from "@/features/apar/model";
import { AparDashboard } from "@/features/apar/AparDashboard";

export default async function AparPage() {
  const { user } = await requirePermission("apar_view");
  const day = today();
  const [units, options] = await Promise.all([
    listUnits(user, day),
    hasPermission(user.role, "assets_manage") ? getAssetFormOptions() : null,
  ]);
  return (
    <AparDashboard
      units={units}
      day={day}
      options={
        options && {
          branches: options.branches,
          locations: options.locations,
          employees: options.employees,
        }
      }
      canInspect={hasPermission(user.role, "apar_inspect")}
      canExport={hasPermission(user.role, "reports_view")}
    />
  );
}
