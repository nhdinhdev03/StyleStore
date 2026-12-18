/* ==========================================================================
   Centralized Ant Design v5 Theme — StyleStore Admin (UI/UX Pro Max)
   Synchronized with Deep Athletic Navy (#0B1324) & Flagship Crimson (#C81E2B)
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
    colorTextSecondary: "#3D4654",
    colorTextTertiary: "#556070",
    colorTextPlaceholder: "#556070",

    colorBgBase: "#FFFFFF",
    colorBgLayout: "#F4F6FA",
    colorBgContainer: "#FFFFFF",
    colorBgElevated: "#FFFFFF",

    colorBorder: "#CBD5E1",
    colorBorderSecondary: "#E2E7EF",
    colorSplit: "#E2E7EF",

    fontFamily:
      "'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontSize: 14,
    borderRadius: 6,
    borderRadiusLG: 12,
    borderRadiusSM: 4,
    controlHeight: 38,
    controlHeightLG: 42,
    controlHeightSM: 32,
    boxShadow: "0 4px 14px rgba(11, 19, 36, 0.07)",
    boxShadowSecondary: "0 18px 42px rgba(11, 19, 36, 0.14)",
  },
  components: {
    Button: {
      primaryShadow: "none",
      defaultShadow: "none",
      dangerShadow: "none",
      defaultBorderColor: "#CBD5E1",
      defaultColor: "#0B1324",
      defaultHoverBorderColor: "#0B1324",
      defaultHoverColor: "#0B1324",
      defaultHoverBg: "#F4F6FA",
      fontWeight: 600,
    },
    Table: {
      headerBg: "#F4F6FA",
      headerColor: "#3D4654",
      headerSplitColor: "transparent",
      borderColor: "#EDF0F5",
      rowHoverBg: "#F8FAFC",
      cellPaddingBlock: 13,
      cellPaddingInline: 14,
      headerBorderRadius: 8,
    },
    Modal: {
      borderRadiusLG: 14,
      headerBg: "#FFFFFF",
      contentBg: "#FFFFFF",
      titleFontSize: 17,
      titleColor: "#0B1324",
    },
    Drawer: {
      colorBgElevated: "#FFFFFF",
    },
    Card: {
      colorBorderSecondary: "#E2E7EF",
      borderRadiusLG: 12,
    },
    Input: {
      colorBorder: "#7F8A9C",
      hoverBorderColor: "#0B1324",
      activeBorderColor: "#0B1324",
      activeShadow: "0 0 0 2px rgba(11, 19, 36, 0.12)",
    },
    Select: {
      colorBorder: "#7F8A9C",
      hoverBorderColor: "#0B1324",
      optionSelectedBg: "#EBEFF5",
    },
    DatePicker: {
      colorBorder: "#7F8A9C",
      hoverBorderColor: "#0B1324",
      activeBorderColor: "#0B1324",
    },
    Tabs: {
      inkBarColor: "#C81E2B",
      itemActiveColor: "#0B1324",
      itemSelectedColor: "#0B1324",
      itemHoverColor: "#C81E2B",
    },
    Tag: {
      borderRadiusSM: 4,
    },
    Pagination: {
      itemActiveBg: "#0B1324",
      borderRadius: 6,
    },
    Tooltip: {
      colorBgSpotlight: "#0B1324",
      colorTextLightSolid: "#F8FAFC",
      borderRadius: 6,
    },
  },
};

export default ADMIN_ANTD_THEME;
