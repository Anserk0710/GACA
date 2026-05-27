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
  assets_manage: ["SUPER_ADMIN", "ADMIN_GA"],

  // Backward compatibility jika masih ada route/menu lama yang memakai transfers_view.
  transfers_view: ["SUPER_ADMIN", "ADMIN_GA", "MANAGER", "PIC_ASSET", "USER"],

  // Phase 6 - Transfer Asset Digital
  transfers_view_all: [
    "SUPER_ADMIN",
    "ADMIN_GA",
    "MANAGER",
    "PIC_ASSET",
    "USER",
  ],
  transfers_create: [
    "SUPER_ADMIN",
    "ADMIN_GA",
    "MANAGER",
    "PIC_ASSET",
    "USER",
  ],
  transfers_review: ["SUPER_ADMIN", "ADMIN_GA"],
  transfers_sign: ["SUPER_ADMIN", "ADMIN_GA", "PIC_ASSET", "USER"],
  transfers_pdf: ["SUPER_ADMIN", "ADMIN_GA", "MANAGER", "PIC_ASSET"],

  incidents_view: ["SUPER_ADMIN", "ADMIN_GA", "MANAGER", "PIC_ASSET", "USER"],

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