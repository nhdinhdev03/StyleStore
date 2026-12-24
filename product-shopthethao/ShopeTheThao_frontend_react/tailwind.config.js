/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  corePlugins: {
    // Keep custom base reset harmonious with shadcn/ui Zinc & Storefront sharp styles
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "rgb(var(--ss-primary-rgb) / <alpha-value>)",
          hover: "rgb(var(--ss-primary-hover-rgb) / <alpha-value>)",
          soft: "rgb(var(--ss-primary-soft-rgb) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "rgb(var(--ss-accent-rgb) / <alpha-value>)",
          hover: "rgb(var(--ss-accent-hover-rgb) / <alpha-value>)",
          soft: "rgb(var(--ss-accent-soft-rgb) / <alpha-value>)",
        },
        canvas: "rgb(var(--ss-bg-rgb) / <alpha-value>)",
        surface: {
          DEFAULT: "rgb(var(--ss-surface-rgb) / <alpha-value>)",
          subtle: "rgb(var(--ss-surface-subtle-rgb) / <alpha-value>)",
          muted: "rgb(var(--ss-surface-muted-rgb) / <alpha-value>)",
          dark: "rgb(var(--ss-surface-dark-rgb) / <alpha-value>)",
        },
        ink: {
          DEFAULT: "rgb(var(--ss-text-rgb) / <alpha-value>)",
          secondary: "rgb(var(--ss-text-secondary-rgb) / <alpha-value>)",
          muted: "rgb(var(--ss-text-muted-rgb) / <alpha-value>)",
          inverse: "rgb(var(--ss-text-inverse-rgb) / <alpha-value>)",
        },
        line: {
          DEFAULT: "rgb(var(--ss-border-rgb) / <alpha-value>)",
          strong: "rgb(var(--ss-border-strong-rgb) / <alpha-value>)",
          subtle: "rgb(var(--ss-border-subtle-rgb) / <alpha-value>)",
          control: "rgb(var(--ss-border-control-rgb) / <alpha-value>)",
        },
        status: {
          success: "rgb(var(--ss-success-rgb) / <alpha-value>)",
          warning: "rgb(var(--ss-warning-rgb) / <alpha-value>)",
          danger: "rgb(var(--ss-danger-rgb) / <alpha-value>)",
          info: "rgb(var(--ss-info-rgb) / <alpha-value>)",
        },
      },
      fontFamily: {
        editorial: ["'Plus Jakarta Sans'", "'Be Vietnam Pro'", "sans-serif"],
        display: ["var(--ss-font-display)"],
        sans: ["'Be Vietnam Pro'", "-apple-system", "BlinkMacSystemFont", "'Segoe UI'", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      borderRadius: {
        xs: "var(--ss-radius-xs)",
        sm: "var(--ss-radius-sm)",
        md: "var(--ss-radius-md)",
        lg: "var(--ss-radius-lg)",
        xl: "var(--ss-radius-xl)",
      },
      boxShadow: {
        "ss-xs": "var(--ss-shadow-xs)",
        "ss-sm": "var(--ss-shadow-sm)",
        "ss-md": "var(--ss-shadow-md)",
        "ss-lg": "var(--ss-shadow-lg)",
      },
      zIndex: {
        sticky: "20",
        header: "40",
        dropdown: "60",
        drawer: "80",
        modal: "100",
        toast: "120",
        tooltip: "200",
      },
      transitionDuration: {
        fast: "150ms",
        base: "240ms",
        slow: "340ms",
      },
      transitionTimingFunction: {
        editorial: "cubic-bezier(0.22, 1, 0.36, 1)",
        snappy: "cubic-bezier(0.2, 0, 0, 1)",
      },
      screens: {
        xs: "360px",
        "3xl": "1920px",
      },
    },
  },
  plugins: [],
};
