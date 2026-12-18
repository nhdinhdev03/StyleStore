/* ==========================================================================
   Centralized Ant Design v5 Theme — StyleStore Admin (UI/UX Pro Max)
   Eliminates ad-hoc !important overrides & unifies every AntD control
   across all 20 Admin routes.
   ========================================================================== */

export const ADMIN_ANTD_THEME = {
  token: {
    colorPrimary: "#0F1115",
    colorPrimaryHover: "#23272F",
    colorPrimaryActive: "#000000",
    colorLink: "#C23B22",
    colorLinkHover: "#9F2D18",
    colorLinkActive: "#7F1D1D",
    colorSuccess: "#047857",
    colorWarning: "#B45309",
    colorError: "#B91C1C",
    colorInfo: "#1D4ED8",

    colorTextBase: "#0F1115",
    colorText: "#0F1115",
    colorTextSecondary: "#474E59",
    colorTextTertiary: "#5B6370",
    colorTextPlaceholder: "#5B6370",

    colorBgBase: "#FFFFFF",
    colorBgLayout: "#F6F7F9",
    colorBgContainer: "#FFFFFF",
    colorBgElevated: "#FFFFFF",

    colorBorder: "#D1D5DB",
    colorBorderSecondary: "#E4E6EB",
    colorSplit: "#E4E6EB",

    fontFamily:
      "'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: 14,
    borderRadius: 8,
    borderRadiusLG: 14,
    borderRadiusSM: 6,
    controlHeight: 38,
    controlHeightLG: 42,
    controlHeightSM: 32,
    boxShadow: "0 4px 12px rgba(15, 17, 21, 0.06)",
    boxShadowSecondary: "0 16px 40px rgba(15, 17, 21, 0.14)",
  },
  components: {
    Button: {
      primaryShadow: "none",
      defaultShadow: "none",
      dangerShadow: "none",
      defaultBorderColor: "#D1D5DB",
      defaultColor: "#0F1115",
      defaultHoverBorderColor: "#0F1115",
      defaultHoverColor: "#0F1115",
      defaultHoverBg: "#F3F4F6",
      fontWeight: 600,
    },
    Table: {
      headerBg: "#F6F7F9",
      headerColor: "#474E59",
      headerSplitColor: "transparent",
      borderColor: "#EEEFF2",
      rowHoverBg: "#FAFAF8",
      cellPaddingBlock: 13,
      cellPaddingInline: 14,
      headerBorderRadius: 10,
    },
    Modal: {
      borderRadiusLG: 16,
      headerBg: "#FFFFFF",
      contentBg: "#FFFFFF",
      titleFontSize: 17,
      titleColor: "#0F1115",
    },
    Drawer: {
      colorBgElevated: "#FFFFFF",
    },
    Card: {
      colorBorderSecondary: "#E4E6EB",
      borderRadiusLG: 14,
    },
    Input: {
      colorBorder: "#8A919E",
      hoverBorderColor: "#0F1115",
      activeBorderColor: "#0F1115",
      activeShadow: "0 0 0 2px rgba(15, 17, 21, 0.1)",
    },
    Select: {
      colorBorder: "#8A919E",
      hoverBorderColor: "#0F1115",
      optionSelectedBg: "#EEF0F4",
    },
    DatePicker: {
      colorBorder: "#8A919E",
      hoverBorderColor: "#0F1115",
      activeBorderColor: "#0F1115",
    },
    Tabs: {
      inkBarColor: "#C23B22",
      itemActiveColor: "#0F1115",
      itemSelectedColor: "#0F1115",
      itemHoverColor: "#C23B22",
    },
    Tag: {
      borderRadiusSM: 6,
    },
    Pagination: {
      itemActiveBg: "#0F1115",
      borderRadius: 8,
    },
    Tooltip: {
      colorBgSpotlight: "#0F1115",
      colorTextLightSolid: "#FAFAF8",
      borderRadius: 8,
    },
  },
};

export default ADMIN_ANTD_THEME;
