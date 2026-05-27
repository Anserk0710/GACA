"use client";

import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import type { Session } from "next-auth";

import AccountTreeIcon from "@mui/icons-material/AccountTree";
import AssessmentIcon from "@mui/icons-material/Assessment";
import BadgeIcon from "@mui/icons-material/Badge";
import BusinessIcon from "@mui/icons-material/Business";
import CategoryIcon from "@mui/icons-material/Category";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import DashboardIcon from "@mui/icons-material/Dashboard";
import DirectionsCarIcon from "@mui/icons-material/DirectionsCar";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FolderIcon from "@mui/icons-material/Folder";
import HistoryIcon from "@mui/icons-material/History";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import LocalFireDepartmentIcon from "@mui/icons-material/LocalFireDepartment";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import PeopleIcon from "@mui/icons-material/People";
import ReportProblemIcon from "@mui/icons-material/ReportProblem";
import SettingsIcon from "@mui/icons-material/Settings";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import WidgetsIcon from "@mui/icons-material/Widgets";
import QrCodeScannerIcon from "@mui/icons-material/QrCodeScanner";

import AppBar from "@mui/material/AppBar";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Collapse from "@mui/material/Collapse";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Toolbar from "@mui/material/Toolbar";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import NextLink from "@/components/shared/NextLink";
import { hasPermission } from "@/features/auth/permissions";
import {
  navigationItems,
  type NavigationGroup,
  type NavigationIcon,
  type NavigationItem,
  type NavigationNode,
} from "@/components/layout/navigation";

const EXPANDED_DRAWER_WIDTH = 292;
const COLLAPSED_DRAWER_WIDTH = 84;

type AppShellProps = {
  session: Session;
  children: ReactNode;
};

function getIcon(icon: NavigationIcon) {
  switch (icon) {
    case "dashboard":
      return <DashboardIcon fontSize="small" />;
    case "master":
      return <FolderIcon fontSize="small" />;
    case "branch":
      return <BusinessIcon fontSize="small" />;
    case "department":
      return <AccountTreeIcon fontSize="small" />;
    case "employee":
      return <BadgeIcon fontSize="small" />;
    case "location":
      return <LocationOnIcon fontSize="small" />;
    case "assets":
      return <Inventory2Icon fontSize="small" />;
    case "asset-category":
      return <CategoryIcon fontSize="small" />;
    case "asset-type":
      return <WidgetsIcon fontSize="small" />;
    case "qr-scan":
      return <QrCodeScannerIcon fontSize="small" />;
    case "transfer":
      return <SwapHorizIcon fontSize="small" />;
    case "incident":
      return <ReportProblemIcon fontSize="small" />;
    case "apar":
      return <LocalFireDepartmentIcon fontSize="small" />;
    case "vehicle":
      return <DirectionsCarIcon fontSize="small" />;
    case "report":
      return <AssessmentIcon fontSize="small" />;
    case "users":
      return <PeopleIcon fontSize="small" />;
    case "audit":
      return <HistoryIcon fontSize="small" />;
    case "settings":
      return <SettingsIcon fontSize="small" />;
    default:
      return <DashboardIcon fontSize="small" />;
  }
}

function isItemActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function isGroupActive(pathname: string, group: NavigationGroup) {
  return group.children.some((child) => isItemActive(pathname, child.href));
}

function getVisibleNavigation(role: Session["user"]["role"]) {
  const visibleNodes: NavigationNode[] = [];

  for (const node of navigationItems) {
    if (node.type === "item") {
      if (hasPermission(role, node.permission)) {
        visibleNodes.push(node);
      }

      continue;
    }

    const visibleChildren = node.children.filter((child) =>
      hasPermission(role, child.permission),
    );

    if (visibleChildren.length > 0) {
      visibleNodes.push({
        ...node,
        children: visibleChildren,
      });
    }
  }

  return visibleNodes;
}

function flattenNavigation(nodes: NavigationNode[]) {
  const items: NavigationItem[] = [];

  for (const node of nodes) {
    if (node.type === "item") {
      items.push(node);
      continue;
    }

    items.push(...node.children);
  }

  return items;
}

function findActiveLabel(pathname: string, nodes: NavigationNode[]) {
  for (const node of nodes) {
    if (node.type === "item" && isItemActive(pathname, node.href)) {
      return node.label;
    }

    if (node.type === "group") {
      const activeChild = node.children.find((child) =>
        isItemActive(pathname, child.href),
      );

      if (activeChild) {
        return activeChild.label;
      }
    }
  }

  return "Dashboard";
}

function NavLeafItem({
  item,
  active,
  nested = false,
  collapsed = false,
  onClick,
}: {
  item: NavigationItem;
  active: boolean;
  nested?: boolean;
  collapsed?: boolean;
  onClick: () => void;
}) {
  const button = (
    <ListItemButton
      component={NextLink}
      href={item.href}
      selected={active}
      onClick={onClick}
      sx={{
        minHeight: 42,
        borderRadius: 2,
        mx: collapsed ? 1.25 : 1,
        mb: 0.25,
        px: collapsed ? 1.25 : 1.5,
        pl: collapsed ? 1.25 : nested ? 3 : 1.5,
        justifyContent: collapsed ? "center" : "flex-start",
        color: active ? "primary.main" : "text.secondary",
        "&.Mui-selected": {
          bgcolor: "primary.light",
          color: "primary.main",
          fontWeight: 700,
        },
        "&.Mui-selected:hover": {
          bgcolor: "primary.light",
        },
        "&:hover": {
          bgcolor: "action.hover",
          color: "text.primary",
        },
      }}
    >
      <ListItemIcon
        sx={{
          minWidth: collapsed ? 0 : 34,
          color: "inherit",
          justifyContent: "center",
        }}
      >
        {getIcon(item.icon)}
      </ListItemIcon>

      {!collapsed ? (
        <ListItemText
          primary={item.label}
          slotProps={{
            primary: {
              sx: {
                fontSize: 14,
                fontWeight: active ? 700 : 500,
              },
            },
          }}
        />
      ) : null}
    </ListItemButton>
  );

  if (!collapsed) {
    return button;
  }

  return (
    <Tooltip title={item.label} placement="right">
      {button}
    </Tooltip>
  );
}

function NavGroupItem({
  group,
  pathname,
  defaultOpen,
  onLeafClick,
}: {
  group: NavigationGroup;
  pathname: string;
  defaultOpen: boolean;
  onLeafClick: () => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const active = isGroupActive(pathname, group);

  return (
    <Box sx={{ mb: 0.5 }}>
      <ListItemButton
        onClick={() => setOpen((current) => !current)}
        selected={active}
        sx={{
          minHeight: 42,
          borderRadius: 2,
          mx: 1,
          mb: 0.25,
          px: 1.5,
          color: active ? "primary.main" : "text.primary",
          "&.Mui-selected": {
            bgcolor: "rgba(15, 61, 94, 0.08)",
          },
          "&.Mui-selected:hover": {
            bgcolor: "rgba(15, 61, 94, 0.1)",
          },
        }}
      >
        <ListItemIcon
          sx={{
            minWidth: 34,
            color: "inherit",
          }}
        >
          {getIcon(group.icon)}
        </ListItemIcon>

        <ListItemText
          primary={group.label}
          slotProps={{
            primary: {
              sx: {
                fontSize: 14,
                fontWeight: active ? 700 : 500,
              }
            },
          }}
        />

        {open ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
      </ListItemButton>

      <Collapse in={open} timeout="auto" unmountOnExit>
        <List disablePadding>
          {group.children.map((child) => (
            <NavLeafItem
              key={child.href}
              item={child}
              nested
              active={isItemActive(pathname, child.href)}
              onClick={onLeafClick}
            />
          ))}
        </List>
      </Collapse>
    </Box>
  );
}

export function AppShell({ session, children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  const drawerWidth = desktopCollapsed ? COLLAPSED_DRAWER_WIDTH : EXPANDED_DRAWER_WIDTH;

  const visibleNavigation = useMemo(() => {
    return getVisibleNavigation(session.user.role);
  }, [session.user.role]);

  const collapsedNavigation = useMemo(() => {
    return flattenNavigation(visibleNavigation);
  }, [visibleNavigation]);

  const activePageLabel = useMemo(() => {
    return findActiveLabel(pathname, visibleNavigation);
  }, [pathname, visibleNavigation]);

  function handleDrawerToggle() {
    setMobileOpen((current) => !current);
  }

  function closeMobileDrawer() {
    setMobileOpen(false);
  }

  function renderDrawerContent(collapsed: boolean) {
    return (
      <Box sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <Box
          sx={{
            px: collapsed ? 1 : 2.5,
            py: 2,
            minHeight: 73,
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "space-between",
            gap: 1,
          }}
        >
          <Box sx={{ minWidth: 0, textAlign: collapsed ? "center" : "left" }}>
            <Typography
              variant="h6"
              color="primary"
              sx={{
                fontWeight: 900,
                letterSpacing: 0.4,
                lineHeight: 1,
              }}
            >
              GACA
            </Typography>

            {!collapsed ? (
              <Typography variant="caption" color="text.secondary" noWrap>
                General Affair Controlling Assets
              </Typography>
            ) : null}
          </Box>

          {!collapsed ? (
            <IconButton
              size="small"
              onClick={() => setDesktopCollapsed(true)}
              sx={{ display: { xs: "none", md: "inline-flex" } }}
              aria-label="Minimize sidebar"
            >
              <ChevronLeftIcon fontSize="small" />
            </IconButton>
          ) : null}
        </Box>

        {collapsed ? (
          <Box sx={{ display: { xs: "none", md: "flex" }, justifyContent: "center", pb: 1 }}>
            <IconButton
              size="small"
              onClick={() => setDesktopCollapsed(false)}
              aria-label="Expand sidebar"
            >
              <ChevronRightIcon fontSize="small" />
            </IconButton>
          </Box>
        ) : null}

        <Divider />

        <List
          component="nav"
          sx={{
            flexGrow: 1,
            py: 1,
            overflowY: "auto",
          }}
        >
          {collapsed
            ? collapsedNavigation.map((item) => (
                <NavLeafItem
                  key={item.href}
                  item={item}
                  collapsed
                  active={isItemActive(pathname, item.href)}
                  onClick={closeMobileDrawer}
                />
              ))
            : visibleNavigation.map((node) => {
                if (node.type === "item") {
                  return (
                    <NavLeafItem
                      key={node.href}
                      item={node}
                      active={isItemActive(pathname, node.href)}
                      onClick={closeMobileDrawer}
                    />
                  );
                }

                return (
                  <NavGroupItem
                    key={node.label}
                    group={node}
                    pathname={pathname}
                    defaultOpen={isGroupActive(pathname, node)}
                    onLeafClick={closeMobileDrawer}
                  />
                );
              })}
        </List>

        <Divider />

        <Box sx={{ p: collapsed ? 1.25 : 2 }}>
          {collapsed ? (
            <Tooltip title="Logout" placement="right">
              <IconButton
                color="inherit"
                onClick={() => signOut({ callbackUrl: "/login" })}
                sx={{
                  width: "100%",
                  borderRadius: 2,
                  border: "1px solid",
                  borderColor: "divider",
                }}
                aria-label="Logout"
              >
                <LogoutIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          ) : (
            <Button
              variant="outlined"
              color="inherit"
              fullWidth
              startIcon={<LogoutIcon />}
              onClick={() => signOut({ callbackUrl: "/login" })}
            >
              Logout
            </Button>
          )}
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "background.default" }}>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
          bgcolor: "background.paper",
          color: "text.primary",
          borderBottom: "1px solid",
          borderColor: "divider",
          transition: (theme) =>
            theme.transitions.create(["width", "margin-left"], {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.shorter,
            }),
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { md: "none" } }}
            aria-label="Buka menu"
          >
            <MenuIcon />
          </IconButton>

          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800 }} noWrap>
              {activePageLabel}
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: { xs: "none", sm: "block" } }}
              noWrap
            >
              GACA Internal Asset Management
            </Typography>
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Box sx={{ display: { xs: "none", sm: "block" }, textAlign: "right" }}>
              <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                {session.user.name}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {session.user.role}
              </Typography>
            </Box>

            <Avatar sx={{ bgcolor: "primary.main", width: 36, height: 36 }}>
              {session.user.name?.charAt(0)?.toUpperCase() ?? "U"}
            </Avatar>
          </Box>
        </Toolbar>
      </AppBar>

      <Box
        component="nav"
        sx={{
          width: { md: drawerWidth },
          flexShrink: { md: 0 },
          transition: (theme) =>
            theme.transitions.create("width", {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.shorter,
            }),
        }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", md: "none" },
            "& .MuiDrawer-paper": {
              width: EXPANDED_DRAWER_WIDTH,
              boxSizing: "border-box",
            },
          }}
        >
          {renderDrawerContent(false)}
        </Drawer>

        <Drawer
          variant="permanent"
          sx={{
            display: { xs: "none", md: "block" },
            "& .MuiDrawer-paper": {
              width: drawerWidth,
              boxSizing: "border-box",
              borderRight: "1px solid",
              borderColor: "divider",
              overflowX: "hidden",
              transition: (theme) =>
                theme.transitions.create("width", {
                  easing: theme.transitions.easing.sharp,
                  duration: theme.transitions.duration.shorter,
                }),
            },
          }}
          open
        >
          {renderDrawerContent(desktopCollapsed)}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { md: `calc(100% - ${drawerWidth}px)` },
          pt: 10,
          px: { xs: 2, sm: 3 },
          pb: 4,
          transition: (theme) =>
            theme.transitions.create(["width"], {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.shorter,
            }),
        }}
      >
        {children}
      </Box>
    </Box>
  );
}