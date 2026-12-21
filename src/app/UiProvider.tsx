"use client";

import { App, ConfigProvider, type ThemeConfig } from "antd";
import idID from "antd/locale/id_ID";
import "dayjs/locale/id";

const theme: ThemeConfig = {
  token: {
    fontFamily: "var(--font-jakarta), sans-serif",
    colorPrimary: "#304B8E",
    colorInfo: "#304B8E",
    colorLink: "#304B8E",
    colorText: "#192945",
    colorTextSecondary: "#53627a",
    colorTextDescription: "#53627a",
    colorTextPlaceholder: "#687589",
    colorBgLayout: "#f8f8f2",
    colorBorder: "#c9d1dc",
    colorBorderSecondary: "#e1e5eb",
    colorError: "#b52f36",
    colorSuccess: "#14714f",
    colorWarning: "#905309",
    borderRadius: 8,
    borderRadiusLG: 12,
    controlHeight: 40,
    controlHeightLG: 48,
    fontWeightStrong: 600,
  },
  components: {
    Button: {
      primaryShadow: "none",
      defaultShadow: "none",
      dangerShadow: "none",
      fontWeight: 600,
    },
    Table: {
      headerBg: "#f3f6fa",
      headerColor: "#435470",
      rowHoverBg: "#f0f9fc",
      cellPaddingBlock: 12,
      cellPaddingInline: 16,
    },
    Menu: {
      itemHeight: 40,
      itemSelectedBg: "#dff5fa",
      itemSelectedColor: "#203c7b",
      iconSize: 20,
      collapsedWidth: 72,
      subMenuItemBg: "transparent",
    },
    Card: { bodyPadding: 20, headerHeight: 56 },
    Layout: { siderBg: "#fff", headerBg: "#fff" },
    Tag: { defaultBg: "#f3f6fa" },
  },
};

export function UiProvider({ children }: { children: React.ReactNode }) {
  return (
    <ConfigProvider locale={idID} theme={theme}>
      <App>{children}</App>
    </ConfigProvider>
  );
}
