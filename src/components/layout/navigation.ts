import type { Permission } from "@/features/auth/permissions";

export type NavigationIcon =
  | "dashboard"
  | "master"
  | "branch"
  | "department"
  | "employee"
  | "location"
  | "assets"
  | "asset-category"
  | "asset-type"
  | "qr-scan"
  | "transfer"
  | "incident"
  | "apar"
  | "vehicle"
  | "report"
  | "users"
  | "audit"
  | "settings";

export type NavigationItem = {
  type: "item";
  label: string;
  href: string;
  icon: NavigationIcon;
  permission: Permission;
};

export type NavigationGroup = {
  type: "group";
  label: string;
  icon: NavigationIcon;
  children: NavigationItem[];
};

export type NavigationNode = NavigationItem | NavigationGroup;

export const navigationItems: NavigationNode[] = [
  {
    type: "item",
    label: "Dashboard",
    href: "/dashboard",
    icon: "dashboard",
    permission: "dashboard_view",
  },
  {
    type: "group",
    label: "Master Data",
    icon: "master",
    children: [
      {
        type: "item",
        label: "Branches",
        href: "/master-data/branches",
        icon: "branch",
        permission: "master_data_view",
      },
      {
        type: "item",
        label: "Departments",
        href: "/master-data/departments",
        icon: "department",
        permission: "master_data_view",
      },
      {
        type: "item",
        label: "Employees / PIC",
        href: "/master-data/employees",
        icon: "employee",
        permission: "master_data_view",
      },
      {
        type: "item",
        label: "Locations",
        href: "/master-data/locations",
        icon: "location",
        permission: "master_data_view",
      },
    ],
  },
  {
    type: "group",
    label: "Assets",
    icon: "assets",
    children: [
      {
        type: "item",
        label: "Asset Categories",
        href: "/master-data/asset-categories",
        icon: "asset-category",
        permission: "master_data_view",
      },
      {
        type: "item",
        label: "Asset Types",
        href: "/master-data/asset-types",
        icon: "asset-type",
        permission: "master_data_view",
      },
      {
        type: "item",
        label: "Asset List",
        href: "/assets",
        icon: "assets",
        permission: "assets_view_all",
      },
      {
        type: "item",
        label: "Scan QR Asset",
        href: "/qr/scan",
        icon: "qr-scan",
        permission: "assets_view_all",
      },
    ],
  },
  {
    type: "group",
    label: "Operations",
    icon: "transfer",
    children: [
      {
        type: "item",
        label: "Transfers",
        href: "/transfers",
        icon: "transfer",
        permission: "transfers_view",
      },
      {
        type: "item",
        label: "Incidents",
        href: "/incidents",
        icon: "incident",
        permission: "incidents_view",
      },
    ],
  },
  {
    type: "group",
    label: "Special Assets",
    icon: "apar",
    children: [
      {
        type: "item",
        label: "APAR",
        href: "/apar",
        icon: "apar",
        permission: "assets_view_all",
      },
      {
        type: "item",
        label: "Vehicles",
        href: "/vehicles",
        icon: "vehicle",
        permission: "assets_view_all",
      },
    ],
  },
  {
    type: "group",
    label: "Reports",
    icon: "report",
    children: [
      {
        type: "item",
        label: "Asset Reports",
        href: "/reports/assets",
        icon: "report",
        permission: "reports_view",
      },
      {
        type: "item",
        label: "Transfer Reports",
        href: "/reports/transfers",
        icon: "report",
        permission: "reports_view",
      },
      {
        type: "item",
        label: "Incident Reports",
        href: "/reports/incidents",
        icon: "report",
        permission: "reports_view",
      },
    ],
  },
  {
    type: "group",
    label: "Administration",
    icon: "settings",
    children: [
      {
        type: "item",
        label: "User Management",
        href: "/users",
        icon: "users",
        permission: "users_view",
      },
      {
        type: "item",
        label: "Audit Logs",
        href: "/audit-logs",
        icon: "audit",
        permission: "audit_logs_view",
      },
      {
        type: "item",
        label: "Settings",
        href: "/settings",
        icon: "settings",
        permission: "settings_manage",
      },
    ],
  },
];