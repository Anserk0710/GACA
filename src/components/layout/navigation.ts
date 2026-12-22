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
  | "apar"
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
  comingSoon?: boolean;
  keywords?: string[];
};

export type NavigationGroup = {
  type: "group";
  id: string;
  label: string;
  icon: NavigationIcon;
  children: NavigationItem[];
};

export type NavigationNode = NavigationItem | NavigationGroup;

export type NavigationSection = {
  id: string;
  label: string;
  items: NavigationNode[];
};

export const navigationSections: NavigationSection[] = [
  {
    id: "utama",
    label: "Utama",
    items: [
      {
        type: "item",
        label: "Dashboard",
        href: "/dashboard",
        icon: "dashboard",
        permission: "dashboard_view",
        keywords: ["ringkasan", "beranda", "statistik", "kpi"],
      },
    ],
  },
  {
    id: "operasional",
    label: "Operasional",
    items: [
      {
        type: "item",
        label: "Daftar aset",
        href: "/assets",
        icon: "assets",
        permission: "assets_view_all",
        keywords: ["inventaris", "barang", "aset", "semua aset"],
      },
      {
        type: "item",
        label: "Riwayat batch",
        href: "/assets/batches",
        icon: "audit",
        permission: "assets_batch_history",
      },
      {
        type: "item",
        label: "Pindai QR",
        href: "/qr/scan",
        icon: "qr-scan",
        permission: "assets_view_all",
        keywords: ["scan", "kamera", "label", "kode qr"],
      },
      {
        type: "item",
        label: "APAR",
        href: "/apar",
        icon: "apar",
        permission: "apar_view",
        keywords: ["pemadam", "inspeksi", "k3", "tabung"],
      },
      {
        type: "item",
        label: "Laporan aset",
        href: "/reports/assets",
        icon: "report",
        permission: "reports_view",
        keywords: ["ekspor", "excel", "pdf", "rekap", "impor"],
      },
    ],
  },
  {
    id: "master-data",
    label: "Data master",
    items: [
      {
        type: "group",
        id: "master",
        label: "Data master",
        icon: "master",
        children: [
          {
            type: "item",
            label: "Cabang",
            href: "/master-data/branches",
            icon: "branch",
            permission: "master_data_view",
            keywords: ["kantor", "branch", "unit"],
          },
          {
            type: "item",
            label: "Departemen",
            href: "/master-data/departments",
            icon: "department",
            permission: "master_data_view",
            keywords: ["divisi", "bagian", "department"],
          },
          {
            type: "item",
            label: "Karyawan dan PIC",
            href: "/master-data/employees",
            icon: "employee",
            permission: "master_data_view",
            keywords: ["pegawai", "penanggung jawab", "staff"],
          },
          {
            type: "item",
            label: "Lokasi",
            href: "/master-data/locations",
            icon: "location",
            permission: "master_data_view",
            keywords: ["ruang", "lantai", "gudang", "tempat"],
          },
          {
            type: "item",
            label: "Kategori aset",
            href: "/master-data/asset-categories",
            icon: "asset-category",
            permission: "master_data_view",
            keywords: ["kelompok", "category"],
          },
          {
            type: "item",
            label: "Tipe aset",
            href: "/master-data/asset-types",
            icon: "asset-type",
            permission: "master_data_view",
            keywords: ["jenis", "sub kategori", "type"],
          },
        ],
      },
    ],
  },
  {
    id: "administrasi",
    label: "Administrasi",
    items: [
      {
        type: "item",
        label: "Pengguna",
        href: "/users",
        icon: "users",
        permission: "users_view",
        keywords: ["user", "akun", "role", "hak akses"],
      },
      {
        type: "item",
        label: "Log audit",
        href: "/audit-logs",
        icon: "audit",
        permission: "audit_logs_view",
        keywords: ["riwayat", "aktivitas", "jejak", "log"],
      },
      {
        type: "item",
        label: "Pengaturan",
        href: "/settings",
        icon: "settings",
        permission: "settings_manage",
        comingSoon: true,
        keywords: ["konfigurasi", "preferensi"],
      },
    ],
  },
];
