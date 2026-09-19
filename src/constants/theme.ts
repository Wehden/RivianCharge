export interface ThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  brand: string;
  brandText: string;
  danger: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  accentOrange: string;
  accentBlue: string;
  /** CSS box-shadow value for elevated cards - tuned per palette/scheme
   * since a plain dark shadow all but disappears on a dark background. */
  cardShadow: string;
}

export type ColorTheme = "classic" | "horizon";
export type Scheme = "light" | "dark";

/** Shared corner radii for the soft-elevated look, used across cards,
 * buttons, inputs, and chips. */
export const RADIUS = { sm: 10, md: 14, lg: 18, pill: 999 };

const classicLight: ThemeColors = {
  background: "#F5F6F5",
  surface: "#FFFFFF",
  surfaceMuted: "#F1F1F1",
  border: "#E3E5E3",
  textPrimary: "#111111",
  textSecondary: "#3A3A3A",
  textMuted: "#6A6A6A",
  brand: "#0B3B36",
  brandText: "#FFFFFF",
  danger: "#B00020",
  success: "#1F8A5C",
  successBg: "#E4F5EC",
  warning: "#7A4A00",
  warningBg: "#FFF4E5",
  accentOrange: "#D9822B",
  accentBlue: "#0B6E8C",
  cardShadow: "0px 2px 12px rgba(15, 23, 20, 0.08)",
};

const classicDark: ThemeColors = {
  background: "#111513",
  surface: "#1C2321",
  surfaceMuted: "#242B29",
  border: "#37423F",
  textPrimary: "#F2F4F3",
  textSecondary: "#C7CDCB",
  textMuted: "#8FA19C",
  brand: "#34A67D",
  brandText: "#FFFFFF",
  danger: "#FF6B6B",
  success: "#3FBE8E",
  successBg: "#1B3A2C",
  warning: "#FFD79A",
  warningBg: "#3A2E12",
  accentOrange: "#F0A85B",
  accentBlue: "#6FC7E8",
  cardShadow: "0px 3px 14px rgba(0, 0, 0, 0.45)",
};

const horizonLight: ThemeColors = {
  background: "#F6F8FA",
  surface: "#FFFFFF",
  surfaceMuted: "#EEF2F6",
  border: "#DFE5EB",
  textPrimary: "#0F172A",
  textSecondary: "#334155",
  textMuted: "#64748B",
  brand: "#0891B2",
  brandText: "#FFFFFF",
  danger: "#DC2626",
  success: "#059669",
  successBg: "#D1FAE5",
  warning: "#B45309",
  warningBg: "#FEF3C7",
  accentOrange: "#EA580C",
  accentBlue: "#2563EB",
  cardShadow: "0px 2px 12px rgba(15, 23, 42, 0.09)",
};

const horizonDark: ThemeColors = {
  background: "#0B1220",
  surface: "#141C2C",
  surfaceMuted: "#1B2438",
  border: "#2A3752",
  textPrimary: "#F1F5F9",
  textSecondary: "#CBD5E1",
  textMuted: "#8DA0B8",
  brand: "#22D3EE",
  brandText: "#04222B",
  danger: "#F87171",
  success: "#34D399",
  successBg: "#0F3D2E",
  warning: "#FBBF24",
  warningBg: "#3F2E0A",
  accentOrange: "#FB923C",
  accentBlue: "#60A5FA",
  cardShadow: "0px 3px 14px rgba(0, 0, 0, 0.5)",
};

const PALETTES: Record<ColorTheme, Record<Scheme, ThemeColors>> = {
  classic: { light: classicLight, dark: classicDark },
  horizon: { light: horizonLight, dark: horizonDark },
};

export function getThemeColors(colorTheme: ColorTheme, scheme: Scheme): ThemeColors {
  return PALETTES[colorTheme][scheme];
}
