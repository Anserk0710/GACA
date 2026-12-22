import type { UserRole } from "@/generated/prisma/client";

const PERMISSIONS_BY_KEY = {
  dashboard_view: [
    "SUPER_ADMIN",
    "ADMIN_GA",
    "MANAGER",
    "PIC_ASSET",
    "USER",
    "VIEWER",
  ],

  master_data_view: ["SUPER_ADMIN", "ADMIN_GA", "VIEWER"],
  master_data_manage: ["SUPER_ADMIN", "ADMIN_GA"],

  users_view: ["SUPER_ADMIN", "ADMIN_GA"],
  users_manage: ["SUPER_ADMIN"],

  assets_view_all: ["SUPER_ADMIN", "ADMIN_GA", "MANAGER"],
  apar_view: ["SUPER_ADMIN", "ADMIN_GA", "MANAGER", "PIC_ASSET"],
  apar_inspect: ["SUPER_ADMIN", "ADMIN_GA", "PIC_ASSET"],
  assets_manage: ["SUPER_ADMIN", "ADMIN_GA"],

  assets_import: ["SUPER_ADMIN", "ADMIN_GA"],
  assets_update_excel: ["SUPER_ADMIN", "ADMIN_GA"],
  assets_update_table: ["SUPER_ADMIN", "ADMIN_GA"],
  assets_export_template: ["SUPER_ADMIN", "ADMIN_GA"],
  assets_batch_history: ["SUPER_ADMIN", "ADMIN_GA"],
  assets_rollback: ["SUPER_ADMIN", "ADMIN_GA"],
  assets_update_finance: ["SUPER_ADMIN", "ADMIN_GA"],

  reports_view: ["SUPER_ADMIN", "ADMIN_GA", "MANAGER", "VIEWER"],
  audit_logs_view: ["SUPER_ADMIN", "ADMIN_GA"],

  settings_manage: ["SUPER_ADMIN"],
} as const satisfies Record<string, readonly UserRole[]>;

export type Permission = keyof typeof PERMISSIONS_BY_KEY;

export const PERMISSIONS: {
  readonly [PermissionKey in Permission]: readonly UserRole[];
} = PERMISSIONS_BY_KEY;

export function hasPermission(role: UserRole, permission: Permission) {
  return PERMISSIONS[permission].includes(role);
}