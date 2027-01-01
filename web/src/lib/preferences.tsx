import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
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
  /** Whether a dark stage is open, which is dark whatever the learner chose. */
  setDarkStage: (open: boolean) => void;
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
  const [isDarkStage, setDarkStage] = useState(false);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // Before the paint, so a dark stage never flashes in the light theme.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = isDarkStage ? "dark" : theme;
  }, [isDarkStage, theme]);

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
      setDarkStage,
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

/** Shows the app in the dark theme while the caller is mounted; the learner's choice stays. */
export function useDarkStage(): void {
  const { setDarkStage } = usePreferences();
  useLayoutEffect(() => {
    setDarkStage(true);
    return () => setDarkStage(false);
  }, [setDarkStage]);
}
