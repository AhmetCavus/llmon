import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { isLocale, LOCALES, preferredLocale, type Copy, type Locale } from "@llmon/shared";
import { readStored, writeStored } from "./storage";

export type ThemeChoice = "light" | "dark";

type Preferences = {
  locale: Locale;
  copy: Copy;
  theme: ThemeChoice;
  setLocale: (locale: Locale) => void;
  setTheme: (theme: ThemeChoice) => void;
  toggleTheme: () => void;
};

const PreferencesContext = createContext<Preferences | null>(null);

function initialLocale(): Locale {
  const stored = readStored("llmon-locale");
  return isLocale(stored) ? stored : preferredLocale(navigator.languages ?? [navigator.language]);
}

function initialTheme(): ThemeChoice {
  // public/theme.js already resolved the remembered or system theme before the first paint.
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const [theme, setThemeState] = useState<ThemeChoice>(initialTheme);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
  }, [theme]);

  const value = useMemo<Preferences>(() => {
    const setLocale = (next: Locale) => {
      writeStored("llmon-locale", next);
      setLocaleState(next);
    };
    const setTheme = (next: ThemeChoice) => {
      writeStored("llmon-theme", next);
      setThemeState(next);
    };
    return {
      locale,
      copy: LOCALES[locale],
      theme,
      setLocale,
      setTheme,
      toggleTheme: () => setTheme(theme === "dark" ? "light" : "dark"),
    };
  }, [locale, theme]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): Preferences {
  const value = useContext(PreferencesContext);
  if (!value) {
    throw new Error("usePreferences must be used inside PreferencesProvider.");
  }
  return value;
}
