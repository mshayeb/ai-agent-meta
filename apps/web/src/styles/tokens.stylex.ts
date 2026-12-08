import * as stylex from "@stylexjs/stylex";

export const colors = stylex.defineVars({
  bgApp: "#F5F7FB",
  bgSurface: "#FFFFFF",
  bgSurfaceAlt: "#EEF2F8",
  bgCode: "#F1F5F9",
  textPrimary: "#0F172A",
  textSecondary: "#475569",
  textMuted: "#64748B",
  borderSubtle: "#E2E8F0",
  borderStrong: "#CBD5E1",
  brandPrimary: "#0866FF",
  brandPrimaryHover: "#0553D6",
  brandTint: "#E7F0FF",
  successBg: "#DCFCE7",
  successText: "#166534",
  warnBg: "#FEF3C7",
  warnText: "#92400E",
  dangerBg: "#FEE2E2",
  dangerText: "#991B1B",
});

export const space = stylex.defineVars({
  xs: "4px",
  sm: "8px",
  md: "12px",
  lg: "16px",
  xl: "24px",
  xxl: "32px",
});

export const radii = stylex.defineVars({
  sm: "6px",
  md: "10px",
  lg: "14px",
  pill: "9999px",
});

export const fontSizes = stylex.defineVars({
  xs: "12px",
  sm: "13px",
  md: "14px",
  lg: "16px",
  xl: "20px",
  xxl: "24px",
});

export const darkTheme = stylex.createTheme(colors, {
  bgApp: "#0B1120",
  bgSurface: "#111A2E",
  bgSurfaceAlt: "#17233B",
  bgCode: "#0D1526",
  textPrimary: "#F8FAFC",
  textSecondary: "#CBD5E1",
  textMuted: "#94A3B8",
  borderSubtle: "#22314D",
  borderStrong: "#33476B",
  brandPrimary: "#3B82F6",
  brandPrimaryHover: "#60A5FA",
  brandTint: "#172B4D",
  successBg: "#123524",
  successText: "#86EFAC",
  warnBg: "#3B2A10",
  warnText: "#FCD34D",
  dangerBg: "#3E151B",
  dangerText: "#FCA5A5",
});
