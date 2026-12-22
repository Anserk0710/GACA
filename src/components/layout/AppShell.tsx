"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import type { Session } from "next-auth";
import {
  Avatar,
  Breadcrumb,
  Drawer,
  Dropdown,
  Tooltip,
  type MenuProps,
} from "antd";
import type { IconProps } from "@phosphor-icons/react";
import { BuildingsIcon } from "@phosphor-icons/react/dist/csr/Buildings";
import { CaretDownIcon } from "@phosphor-icons/react/dist/csr/CaretDown";
import { ChartBarIcon } from "@phosphor-icons/react/dist/csr/ChartBar";
import { ClockCounterClockwiseIcon } from "@phosphor-icons/react/dist/csr/ClockCounterClockwise";
import { FireExtinguisherIcon } from "@phosphor-icons/react/dist/csr/FireExtinguisher";
import { FolderIcon } from "@phosphor-icons/react/dist/csr/Folder";
import { FoldersIcon } from "@phosphor-icons/react/dist/csr/Folders";
import { GearSixIcon } from "@phosphor-icons/react/dist/csr/GearSix";
import { IdentificationCardIcon } from "@phosphor-icons/react/dist/csr/IdentificationCard";
import { ListIcon } from "@phosphor-icons/react/dist/csr/List";
import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlass";
import { MapPinIcon } from "@phosphor-icons/react/dist/csr/MapPin";
import { PackageIcon } from "@phosphor-icons/react/dist/csr/Package";
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus";
import { QrCodeIcon } from "@phosphor-icons/react/dist/csr/QrCode";
import { SidebarSimpleIcon } from "@phosphor-icons/react/dist/csr/SidebarSimple";
import { SignOutIcon } from "@phosphor-icons/react/dist/csr/SignOut";
import { SquaresFourIcon } from "@phosphor-icons/react/dist/csr/SquaresFour";
import { StackIcon } from "@phosphor-icons/react/dist/csr/Stack";
import { TreeStructureIcon } from "@phosphor-icons/react/dist/csr/TreeStructure";
import { UsersThreeIcon } from "@phosphor-icons/react/dist/csr/UsersThree";
import { hasPermission } from "@/features/auth/permissions";
import {
  navigationSections,
  type NavigationIcon,
  type NavigationItem,
} from "./navigation";
import styles from "./AppShell.module.css";

const icons: Record<NavigationIcon, ComponentType<IconProps>> = {
  dashboard: SquaresFourIcon,
  master: FoldersIcon,
  branch: BuildingsIcon,
  department: TreeStructureIcon,
  employee: IdentificationCardIcon,
  location: MapPinIcon,
  assets: PackageIcon,
  "asset-category": FolderIcon,
  "asset-type": StackIcon,
  "qr-scan": QrCodeIcon,
  apar: FireExtinguisherIcon,
  report: ChartBarIcon,
  users: UsersThreeIcon,
  audit: ClockCounterClockwiseIcon,
  settings: GearSixIcon,
};

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN_GA: "Admin GA",
  MANAGER: "Manager",
  PIC_ASSET: "PIC Aset",
  USER: "Pengguna",
  VIEWER: "Viewer",
};

type CommandEntry = {
  id: string;
  group: "Menu" | "Aksi cepat";
  label: string;
  meta: string;
  href: string;
  icon: NavigationIcon;
  keywords: string;
};

const noopSubscribe = () => () => {};
const getIsMacClient = () =>
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/.test(navigator.platform);
const getIsMacServer = () => false;

function formatRole(role: string) {
  return ROLE_LABELS[role] ?? role.replaceAll("_", " ");
}

function matchesPath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

function getVisibleSections(role: Session["user"]["role"]) {
  const canSee = (item: NavigationItem) =>
    hasPermission(role, item.permission);

  return navigationSections
    .map((section) => ({
      ...section,
      items: section.items
        .map((node) => {
          if (node.type === "item") {
            return canSee(node) ? node : null;
          }
          const children = node.children.filter(canSee);
          return children.length ? { ...node, children } : null;
        })
        .filter((node): node is NonNullable<typeof node> => node !== null),
    }))
    .filter((section) => section.items.length > 0);
}

function findActiveContext(
  sections: ReturnType<typeof getVisibleSections>,
  pathname: string,
) {
  for (const section of sections) {
    for (const node of section.items) {
      if (node.type === "item") {
        if (matchesPath(pathname, node.href)) {
          return { section, group: null, item: node };
        }
      } else {
        const match = node.children.find((child) =>
          matchesPath(pathname, child.href),
        );
        if (match) {
          return { section, group: node, item: match };
        }
      }
    }
  }
  return null;
}

function getSubRouteLabel(pathname: string, baseHref?: string): string | null {
  if (!baseHref || pathname === baseHref) return null;
  if (pathname === "/assets/create") return "Tambah aset";
  if (pathname.endsWith("/edit")) return "Ubah";
  if (baseHref === "/apar" && pathname.startsWith("/apar/")) {
    return "Detail APAR";
  }
  if (
    baseHref === "/assets" &&
    pathname.startsWith("/assets/") &&
    pathname !== "/assets/create"
  ) {
    return "Detail aset";
  }
  return null;
}

function isEditableElement(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export function AppShell({
  session: { user },
  children,
}: {
  session: Session;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isMac = useSyncExternalStore(
    noopSubscribe,
    getIsMacClient,
    getIsMacServer,
  );

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [groupOverrides, setGroupOverrides] = useState<Record<string, boolean>>(
    {},
  );
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [cmdIndex, setCmdIndex] = useState(0);

  const cmdInputRef = useRef<HTMLInputElement>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);

  const canScanQr = hasPermission(user.role, "assets_view_all");
  const canCreateAsset = hasPermission(user.role, "assets_manage");
  const showTopbarCreateAsset =
    canCreateAsset && pathname !== "/assets" && pathname !== "/assets/create";

  const visibleSections = getVisibleSections(user.role);
  const activeContext = findActiveContext(visibleSections, pathname);

  const commandEntries: CommandEntry[] = [];

  if (canCreateAsset) {
    commandEntries.push({
      id: "action-create-asset",
      group: "Aksi cepat",
      label: "Tambah aset baru",
      meta: "/assets/create",
      href: "/assets/create",
      icon: "assets",
      keywords: "tambah aset baru create input inventaris",
    });
  }

  if (canScanQr) {
    commandEntries.push({
      id: "action-scan-qr",
      group: "Aksi cepat",
      label: "Pindai QR aset",
      meta: "/qr/scan",
      href: "/qr/scan",
      icon: "qr-scan",
      keywords: "pindai scan qr kamera label",
    });
  }

  for (const section of visibleSections) {
    for (const node of section.items) {
      if (node.type === "item") {
        if (node.comingSoon) continue;
        commandEntries.push({
          id: node.href,
          group: "Menu",
          label: node.label,
          meta: `${section.label} · ${node.href}`,
          href: node.href,
          icon: node.icon,
          keywords: [
            node.label,
            section.label,
            node.href,
            ...(node.keywords ?? []),
          ].join(" "),
        });
      } else {
        for (const child of node.children) {
          if (child.comingSoon) continue;
          commandEntries.push({
            id: child.href,
            group: "Menu",
            label: child.label,
            meta: `${node.label} · ${child.href}`,
            href: child.href,
            icon: child.icon,
            keywords: [
              child.label,
              node.label,
              child.href,
              ...(child.keywords ?? []),
            ].join(" "),
          });
        }
      }
    }
  }

  const normalizedQuery = cmdQuery.trim().toLowerCase();
  const filteredCommands = normalizedQuery
    ? commandEntries.filter(
        (entry) =>
          entry.label.toLowerCase().includes(normalizedQuery) ||
          entry.meta.toLowerCase().includes(normalizedQuery) ||
          entry.keywords.toLowerCase().includes(normalizedQuery),
      )
    : commandEntries;

  const openCommandPalette = () => {
    setCmdQuery("");
    setCmdIndex(0);
    setCmdOpen(true);
  };

  const closeCommandPalette = () => {
    setCmdOpen(false);
  };

  const runCommand = (entry: CommandEntry) => {
    setCmdOpen(false);
    setMobileOpen(false);
    router.push(entry.href);
  };

  useEffect(() => {
    if (!cmdOpen) return;
    lastFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    requestAnimationFrame(() => cmdInputRef.current?.focus());

    return () => {
      const prev = lastFocusRef.current;
      if (prev && document.contains(prev)) {
        requestAnimationFrame(() => prev.focus());
      }
    };
  }, [cmdOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCmdOpen((prev) => {
          if (!prev) {
            setCmdQuery("");
            setCmdIndex(0);
          }
          return !prev;
        });
        return;
      }

      if (event.key === "Escape" && cmdOpen) {
        event.preventDefault();
        setCmdOpen(false);
        return;
      }

      if (
        !cmdOpen &&
        event.key === "[" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isEditableElement(event.target)
      ) {
        setCollapsed((prev) => !prev);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cmdOpen]);

  const handleSignOut = () => signOut({ callbackUrl: "/login" });

  const shortcutHint = isMac ? "⌘K" : "Ctrl K";
  const roleLabel = formatRole(user.role);
  const avatarInitial = user.name?.charAt(0).toUpperCase() || "U";
  const subRouteLabel = getSubRouteLabel(pathname, activeContext?.item.href);

  const breadcrumbItems: Array<{ title: ReactNode }> = [
    {
      title: <Link href="/dashboard">GACA</Link>,
    },
  ];

  if (activeContext?.group) {
    breadcrumbItems.push({ title: activeContext.group.label });
  }

  if (activeContext?.item) {
    if (subRouteLabel) {
      breadcrumbItems.push({
        title: (
          <Link href={activeContext.item.href}>{activeContext.item.label}</Link>
        ),
      });
      breadcrumbItems.push({ title: subRouteLabel });
    } else {
      breadcrumbItems.push({ title: activeContext.item.label });
    }
  } else {
    breadcrumbItems.push({ title: "Akses" });
  }

  const profileMenuItems: MenuProps["items"] = [
    {
      key: "identity",
      disabled: true,
      label: (
        <div className={styles.dropdownHeader}>
          <span className={styles.dropdownHeaderName}>{user.name}</span>
          <span className={styles.dropdownHeaderMeta}>
            {user.email || roleLabel}
          </span>
        </div>
      ),
    },
    { type: "divider" },
    {
      key: "logout",
      label: "Keluar",
      icon: <SignOutIcon size={16} aria-hidden="true" />,
      danger: true,
      onClick: handleSignOut,
    },
  ];

  const renderNavLink = (
    item: NavigationItem,
    isCollapsed: boolean,
    isChild = false,
  ) => {
    const Icon = icons[item.icon];
    const active = matchesPath(pathname, item.href);

    if (item.comingSoon) {
      const disabledNode = (
        <span
          className={`${styles.navItem} ${styles.navItemDisabled} ${
            isChild ? styles.childItem : ""
          } ${isCollapsed ? styles.navItemCollapsed : ""}`}
          aria-disabled="true"
        >
          <span className={styles.iconSlot} aria-hidden="true">
            <Icon size={18} />
          </span>
          {!isCollapsed && (
            <>
              <span className={styles.navLabel}>{item.label}</span>
              <span className={styles.soonTag}>Segera</span>
            </>
          )}
        </span>
      );

      return isCollapsed ? (
        <Tooltip
          key={item.href}
          placement="right"
          title={`${item.label} (Segera)`}
        >
          {disabledNode}
        </Tooltip>
      ) : (
        <div key={item.href}>{disabledNode}</div>
      );
    }

    const linkNode = (
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        aria-label={isCollapsed ? item.label : undefined}
        onClick={() => setMobileOpen(false)}
        className={`${styles.navItem} ${active ? styles.navItemActive : ""} ${
          isChild ? styles.childItem : ""
        } ${isCollapsed ? styles.navItemCollapsed : ""}`}
      >
        <span className={styles.iconSlot} aria-hidden="true">
          <Icon size={18} weight={active ? "fill" : "regular"} />
        </span>
        {!isCollapsed && <span className={styles.navLabel}>{item.label}</span>}
      </Link>
    );

    return isCollapsed ? (
      <Tooltip key={item.href} placement="right" title={item.label}>
        {linkNode}
      </Tooltip>
    ) : (
      <div key={item.href}>{linkNode}</div>
    );
  };

  const renderNavigation = (isCollapsed: boolean, inDrawer = false) =>
    visibleSections.map((section, sectionIdx) => (
      <div
        key={section.id}
        className={`${styles.section} ${
          sectionIdx === 0 ? styles.sectionFirst : ""
        } ${isCollapsed ? styles.sectionCollapsed : ""}`}
      >
        {!isCollapsed && (
          <div className={styles.sectionLabel}>{section.label}</div>
        )}
        {section.items.map((node) => {
          if (node.type === "item") {
            return renderNavLink(node, isCollapsed);
          }

          const Icon = icons[node.icon];
          const groupActive = node.children.some((child) =>
            matchesPath(pathname, child.href),
          );
          const groupOpen = groupOverrides[node.id] ?? groupActive;

          if (isCollapsed && !inDrawer) {
            const groupMenuItems: MenuProps["items"] = node.children.map(
              (child) => {
                const ChildIcon = icons[child.icon];
                return {
                  key: child.href,
                  icon: <ChildIcon size={16} aria-hidden="true" />,
                  label: (
                    <Link
                      href={child.href}
                      aria-current={
                        matchesPath(pathname, child.href) ? "page" : undefined
                      }
                    >
                      {child.label}
                    </Link>
                  ),
                };
              },
            );

            return (
              <Dropdown
                key={node.id}
                placement="rightTop"
                trigger={["hover", "click"]}
                menu={{
                  items: groupMenuItems,
                  selectedKeys: activeContext?.item
                    ? [activeContext.item.href]
                    : [],
                }}
              >
                <button
                  type="button"
                  aria-label={node.label}
                  className={`${styles.navItem} ${styles.navItemCollapsed} ${
                    groupActive ? styles.navItemActive : ""
                  }`}
                >
                  <span className={styles.iconSlot} aria-hidden="true">
                    <Icon size={18} weight={groupActive ? "fill" : "regular"} />
                  </span>
                </button>
              </Dropdown>
            );
          }

          return (
            <div key={node.id} className={styles.group}>
              <button
                type="button"
                aria-expanded={groupOpen}
                onClick={() =>
                  setGroupOverrides((prev) => ({
                    ...prev,
                    [node.id]: !groupOpen,
                  }))
                }
                className={`${styles.groupTrigger} ${
                  groupActive ? styles.groupTriggerActive : ""
                }`}
              >
                <span className={styles.iconSlot} aria-hidden="true">
                  <Icon size={18} weight={groupActive ? "fill" : "regular"} />
                </span>
                <span className={styles.navLabel}>{node.label}</span>
                <span
                  className={`${styles.groupChevron} ${
                    groupOpen ? styles.groupChevronOpen : ""
                  }`}
                  aria-hidden="true"
                >
                  <CaretDownIcon size={14} />
                </span>
              </button>
              {groupOpen && (
                <div className={styles.groupChildren}>
                  {node.children.map((child) =>
                    renderNavLink(child, false, true),
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    ));

  let lastCommandGroup: CommandEntry["group"] | null = null;
  const commandRows = filteredCommands.map((entry) => {
    const showGroup = entry.group !== lastCommandGroup;
    lastCommandGroup = entry.group;
    return { entry, showGroup };
  });

  const activeCmdIndex = filteredCommands.length
    ? Math.min(cmdIndex, filteredCommands.length - 1)
    : 0;

  return (
    <div className={`shell ${styles.shellLayout}`}>
      <a className="skip" href="#main">
        Ke konten utama
      </a>

      {/* Desktop Architectural Light Sidebar */}
      <aside
        className={`desktop-nav ${styles.sidebar} ${
          collapsed ? styles.sidebarCollapsed : ""
        }`}
        aria-label="Navigasi utama"
      >
        <Link
          href="/dashboard"
          className={`${styles.brand} ${
            collapsed ? styles.brandCollapsed : ""
          }`}
          aria-label="GACA — Dashboard"
        >
          <Image
            src="/Logo/Logo.png"
            alt=""
            width={32}
            height={32}
            className={styles.brandLogo}
          />
          {!collapsed && (
            <span className={styles.brandText}>
              <span className={styles.brandName}>GACA</span>
              <span className={styles.brandSub}>Kontrol Aset</span>
            </span>
          )}
        </Link>

        <div className={styles.searchWrap}>
          {collapsed ? (
            <Tooltip placement="right" title={`Cari menu (${shortcutHint})`}>
              <button
                type="button"
                className={`${styles.searchBtn} ${styles.searchBtnCollapsed}`}
                onClick={openCommandPalette}
                aria-label="Cari menu"
              >
                <MagnifyingGlassIcon size={16} aria-hidden="true" />
              </button>
            </Tooltip>
          ) : (
            <button
              type="button"
              className={styles.searchBtn}
              onClick={openCommandPalette}
              aria-label={`Cari menu (${shortcutHint})`}
            >
              <MagnifyingGlassIcon size={16} aria-hidden="true" />
              <span className={styles.searchLabel}>Cari menu</span>
              <span className={styles.keycap}>{shortcutHint}</span>
            </button>
          )}
        </div>

        <nav className={styles.navScroll} aria-label="Menu navigasi">
          {renderNavigation(collapsed)}
        </nav>

        <div className={styles.sidebarFooter}>
          {collapsed ? (
            <Tooltip placement="right" title="Keluar">
              <button
                type="button"
                className={`${styles.logoutBtn} ${styles.logoutBtnCollapsed}`}
                onClick={handleSignOut}
                aria-label="Keluar"
              >
                <SignOutIcon size={18} aria-hidden="true" />
              </button>
            </Tooltip>
          ) : (
            <button
              type="button"
              className={styles.logoutBtn}
              onClick={handleSignOut}
            >
              <span className={styles.iconSlot} aria-hidden="true">
                <SignOutIcon size={18} />
              </span>
              <span>Keluar</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      <Drawer
        title={
          <div className={styles.drawerHeader}>
            <Image
              src="/Logo/Logo.png"
              alt=""
              width={28}
              height={28}
              className={styles.brandLogo}
            />
            <span className={styles.brandText}>
              <span className={styles.brandName}>GACA</span>
              <span className={styles.brandSub}>Kontrol Aset</span>
            </span>
          </div>
        }
        open={mobileOpen}
        placement="left"
        size={300}
        onClose={() => setMobileOpen(false)}
        styles={{
          body: {
            padding: 0,
            display: "flex",
            flexDirection: "column",
            height: "100%",
          },
        }}
      >
        <div className={styles.searchWrap}>
          <button
            type="button"
            className={styles.searchBtn}
            onClick={() => {
              setMobileOpen(false);
              openCommandPalette();
            }}
          >
            <MagnifyingGlassIcon size={16} aria-hidden="true" />
            <span className={styles.searchLabel}>Cari menu</span>
          </button>
        </div>
        <nav className={styles.drawerNav} aria-label="Navigasi utama mobile">
          {renderNavigation(false, true)}
        </nav>
        <div className={styles.drawerFooter}>
          <button
            type="button"
            className={styles.logoutBtn}
            onClick={handleSignOut}
          >
            <span className={styles.iconSlot} aria-hidden="true">
              <SignOutIcon size={18} />
            </span>
            <span>Keluar</span>
          </button>
        </div>
      </Drawer>

      {/* Main Column */}
      <div className={styles.mainCol}>
        <header className={`topbar ${styles.header}`}>
          <button
            type="button"
            className={`${styles.iconBtn} ${styles.mobileToggle}`}
            aria-expanded={mobileOpen}
            aria-label="Buka menu"
            onClick={() => setMobileOpen(true)}
          >
            <ListIcon size={22} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`${styles.iconBtn} ${styles.desktopToggle}`}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Perluas menu" : "Ciutkan menu"}
            title={collapsed ? "Perluas menu ([)" : "Ciutkan menu ([)"}
            onClick={() => setCollapsed((prev) => !prev)}
          >
            <SidebarSimpleIcon size={20} aria-hidden="true" />
          </button>

          <div className={styles.breadcrumbWrap}>
            <Breadcrumb items={breadcrumbItems} />
          </div>

          <div className={styles.headerActions}>
            <button
              type="button"
              className={`${styles.iconBtn} ${styles.mobileSearchBtn}`}
              aria-label="Cari menu"
              onClick={openCommandPalette}
            >
              <MagnifyingGlassIcon size={20} aria-hidden="true" />
            </button>

            {canScanQr && (
              <Link href="/qr/scan" className={styles.actionSecondary}>
                <QrCodeIcon size={16} aria-hidden="true" />
                <span>Pindai QR</span>
              </Link>
            )}

            {showTopbarCreateAsset && (
              <Link href="/assets/create" className={styles.actionPrimary}>
                <PlusIcon size={16} weight="bold" aria-hidden="true" />
                <span>Tambah aset</span>
              </Link>
            )}

            <span className={styles.headerDivider} aria-hidden="true" />

            <Dropdown trigger={["click"]} menu={{ items: profileMenuItems }}>
              <button
                type="button"
                className={styles.profileBtn}
                aria-label={`Menu akun ${user.name}`}
              >
                <Avatar size={32} className={styles.avatar}>
                  {avatarInitial}
                </Avatar>
                <span className={styles.profileMeta}>
                  <span className={styles.profileName}>{user.name}</span>
                  <span className={styles.profileRole}>{roleLabel}</span>
                </span>
                <CaretDownIcon
                  size={14}
                  className={styles.profileCaret}
                  aria-hidden="true"
                />
              </button>
            </Dropdown>
          </div>
        </header>

        <main id="main" className="workspace">
          {children}
        </main>
      </div>

      {/* Command Palette Modal */}
      {cmdOpen && (
        <div
          className={styles.cmdOverlay}
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeCommandPalette();
          }}
        >
          <div
            className={styles.cmdDialog}
            role="dialog"
            aria-modal="true"
            aria-label="Cari menu dan aksi cepat"
          >
            <div className={styles.cmdInputRow}>
              <MagnifyingGlassIcon size={18} aria-hidden="true" />
              <input
                ref={cmdInputRef}
                type="text"
                className={styles.cmdInput}
                value={cmdQuery}
                onChange={(e) => {
                  setCmdQuery(e.target.value);
                  setCmdIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setCmdIndex((prev) =>
                      filteredCommands.length
                        ? (prev + 1) % filteredCommands.length
                        : 0,
                    );
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setCmdIndex((prev) =>
                      filteredCommands.length
                        ? (prev - 1 + filteredCommands.length) %
                          filteredCommands.length
                        : 0,
                    );
                  } else if (e.key === "Enter") {
                    const entry =
                      filteredCommands[
                        Math.min(cmdIndex, filteredCommands.length - 1)
                      ];
                    if (entry) {
                      e.preventDefault();
                      runCommand(entry);
                    }
                  }
                }}
                placeholder="Cari menu atau aksi cepat"
                aria-label="Cari menu atau aksi cepat"
              />
              <button
                type="button"
                className={styles.cmdEscBtn}
                onClick={closeCommandPalette}
              >
                Esc
              </button>
            </div>
            <div className={styles.cmdList} role="listbox">
              {commandRows.length === 0 ? (
                <div className={styles.cmdEmpty}>
                  Tidak ada menu yang cocok dengan &ldquo;{cmdQuery}&rdquo;
                </div>
              ) : (
                commandRows.map(({ entry, showGroup }, idx) => {
                  const Icon = icons[entry.icon];
                  return (
                    <div key={entry.id}>
                      {showGroup && (
                        <div className={styles.cmdGroupLabel}>
                          {entry.group}
                        </div>
                      )}
                      <button
                        type="button"
                        role="option"
                        aria-selected={idx === activeCmdIndex}
                        onMouseEnter={() => setCmdIndex(idx)}
                        onClick={() => runCommand(entry)}
                        className={`${styles.cmdItem} ${
                          idx === activeCmdIndex ? styles.cmdItemSelected : ""
                        }`}
                      >
                        <span className={styles.iconSlot} aria-hidden="true">
                          <Icon size={18} />
                        </span>
                        <span className={styles.cmdItemText}>
                          <span className={styles.cmdItemTitle}>
                            {entry.label}
                          </span>
                          <span className={styles.cmdItemMeta}>
                            {entry.meta}
                          </span>
                        </span>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
            <div className={styles.cmdFooter}>
              <span>Navigasi ↑ ↓ · Enter untuk membuka</span>
              <span>{shortcutHint}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
