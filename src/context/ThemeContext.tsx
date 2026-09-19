import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useColorScheme } from "react-native";
import { ColorTheme, getThemeColors, Scheme, ThemeColors } from "../constants/theme";

export type ThemePreference = "light" | "dark" | "system";

const PREFERENCE_KEY = "rivian-charge:theme";
const COLOR_THEME_KEY = "rivian-charge:color-theme";
const VALID_PREFERENCES: ThemePreference[] = ["light", "dark", "system"];
const VALID_COLOR_THEMES: ColorTheme[] = ["classic", "horizon"];

interface ThemeContextValue {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
  colorTheme: ColorTheme;
  setColorTheme: (theme: ColorTheme) => void;
  scheme: Scheme;
  colors: ThemeColors;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("system");
  const [colorTheme, setColorThemeState] = useState<ColorTheme>("classic");

  useEffect(() => {
    AsyncStorage.getItem(PREFERENCE_KEY)
      .then((raw) => {
        if (raw && VALID_PREFERENCES.includes(raw as ThemePreference)) {
          setPreferenceState(raw as ThemePreference);
        }
      })
      .catch(() => {
        // Ignore corrupt/missing storage - default to following the system.
      });
    AsyncStorage.getItem(COLOR_THEME_KEY)
      .then((raw) => {
        if (raw && VALID_COLOR_THEMES.includes(raw as ColorTheme)) {
          setColorThemeState(raw as ColorTheme);
        }
      })
      .catch(() => {
        // Ignore corrupt/missing storage - default to Classic.
      });
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    AsyncStorage.setItem(PREFERENCE_KEY, next).catch(() => {});
  }, []);

  const setColorTheme = useCallback((next: ColorTheme) => {
    setColorThemeState(next);
    AsyncStorage.setItem(COLOR_THEME_KEY, next).catch(() => {});
  }, []);

  const scheme: Scheme = preference === "system" ? (systemScheme === "dark" ? "dark" : "light") : preference;
  const colors = getThemeColors(colorTheme, scheme);

  return (
    <ThemeContext.Provider value={{ preference, setPreference, colorTheme, setColorTheme, scheme, colors }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within a ThemeProvider");
  return ctx;
}
