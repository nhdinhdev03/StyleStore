/* ==========================================================================
   Centralized Ant Design v5 Theme — StyleStore Admin OS (UI/UX Pro Max 2026)
   Elevated Obsidian Navy (#0B1324) + Flagship Crimson (#C81E2B)
   ========================================================================== */

export const ADMIN_ANTD_THEME = {
  token: {
    colorPrimary: "#0B1324",
    colorPrimaryHover: "#1B2A4A",
    colorPrimaryActive: "#060B14",
    colorLink: "#C81E2B",
    colorLinkHover: "#9F1520",
    colorLinkActive: "#7F101A",
    colorSuccess: "#047857",
    colorWarning: "#B45309",
    colorError: "#B91C1C",
    colorInfo: "#1D4ED8",

    colorTextBase: "#0B1324",
    colorText: "#0B1324",
    colorTextSecondary: "#414B5B",
    colorTextTertiary: "#5A6577",
    colorTextPlaceholder: "#6B7789",

    colorBgBase: "#FFFFFF",
    colorBgLayout: "#F2F4F8",
    colorBgContainer: "#FFFFFF",
    colorBgElevated: "#FFFFFF",

    colorBorder: "#D7DFEA",
    colorBorderSecondary: "#EAEFF6",
    colorSplit: "#EAEFF6",

    fontFamily:
      "'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: 14,
    borderRadius: 8,
    borderRadiusLG: 14,
    borderRadiusSM: 6,
    controlHeight: 38,
    controlHeightLG: 42,
    controlHeightSM: 32,
    boxShadow: "0 1px 2px rgba(11, 19, 36, 0.04), 0 8px 24px -12px rgba(11, 19, 36, 0.1)",
    boxShadowSecondary: "0 20px 48px -12px rgba(11, 19, 36, 0.18)",
  },
  components: {
    Button: {
      primaryShadow: "0 1px 2px rgba(11, 19, 36, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.12)",
      defaultShadow: "0 1px 2px rgba(11, 19, 36, 0.04)",
      dangerShadow: "none",
      defaultBorderColor: "#D4DCE8",
      defaultColor: "#0B1324",
      defaultHoverBorderColor: "#0B1324",
      defaultHoverColor: "#0B1324",
      defaultHoverBg: "#F5F7FB",
      borderRadius: 8,
      fontWeight: 600,
    },
    Table: {
      headerBg: "#F6F8FC",
      headerColor: "#475569",
      headerSplitColor: "transparent",
      borderColor: "#EDF1F7",
      rowHoverBg: "#F4F7FC",
      cellPaddingBlock: 13,
      cellPaddingInline: 14,
      headerBorderRadius: 10,
    },
    Modal: {
      borderRadiusLG: 16,
      headerBg: "#FFFFFF",
      contentBg: "#FFFFFF",
      titleFontSize: 17,
      titleColor: "#0B1324",
      paddingContentHorizontalLG: 24,
    },
    Drawer: {
      colorBgElevated: "#FFFFFF",
    },
    Card: {
      colorBorderSecondary: "#E7ECF4",
      borderRadiusLG: 14,
    },
    Input: {
      colorBorder: "#CBD5E1",
      hoverBorderColor: "#0B1324",
      activeBorderColor: "#0B1324",
      activeShadow: "0 0 0 3px rgba(11, 19, 36, 0.08)",
      borderRadius: 8,
    },
    InputNumber: {
      colorBorder: "#CBD5E1",
      hoverBorderColor: "#0B1324",
      activeBorderColor: "#0B1324",
      activeShadow: "0 0 0 3px rgba(11, 19, 36, 0.08)",
      borderRadius: 8,
    },
    Select: {
      colorBorder: "#CBD5E1",
      hoverBorderColor: "#0B1324",
      activeBorderColor: "#0B1324",
      activeOutlineColor: "rgba(11, 19, 36, 0.08)",
      optionSelectedBg: "#EEF2F7",
      optionSelectedFontWeight: 600,
      borderRadius: 8,
    },
    DatePicker: {
      colorBorder: "#CBD5E1",
      hoverBorderColor: "#0B1324",
      activeBorderColor: "#0B1324",
      activeShadow: "0 0 0 3px rgba(11, 19, 36, 0.08)",
      borderRadius: 8,
    },
    Tabs: {
      inkBarColor: "#C81E2B",
      itemActiveColor: "#0B1324",
      itemSelectedColor: "#0B1324",
      itemHoverColor: "#C81E2B",
      titleFontSize: 13.5,
    },
    Tag: {
      borderRadiusSM: 6,
    },
    Pagination: {
      itemActiveBg: "#0B1324",
      borderRadius: 8,
    },
    Tooltip: {
      colorBgSpotlight: "#0B1324",
      colorTextLightSolid: "#F8FAFC",
      borderRadius: 8,
    },
    Switch: {
      colorPrimary: "#047857",
      colorPrimaryHover: "#059669",
    },
  },
};

export default ADMIN_ANTD_THEME;
