"use client";

import React, { createContext, useContext, useEffect, useSyncExternalStore } from "react";

export type ThemeMode = "light" | "dark";
export type ThemePalette = "laranja" | "vermelho" | "verde";
export type BgStyleMode = "sutil" | "imersivo";

interface ThemeContextType {
  theme: ThemeMode;
  palette: ThemePalette;
  bgStyle: BgStyleMode;
  toggleTheme: () => void;
  setPalette: (newPalette: ThemePalette) => void;
  setBgStyle: (newStyle: BgStyleMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = "elo-natal-theme";
const PALETTE_STORAGE_KEY = "elo-natal-palette-v2";
const BG_STYLE_STORAGE_KEY = "elo-natal-bg-style-v2";
const DEFAULT_SNAPSHOT = "light|vermelho|imersivo";

const listeners = new Set<() => void>();

function emitThemeChange() {
  for (const listener of listeners) listener();
}

function subscribeThemeStore(callback: () => void) {
  listeners.add(callback);
  const onStorage = () => callback();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getThemeSnapshot(): string {
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    const theme: ThemeMode = savedTheme === "dark" ? "dark" : "light";

    const savedPalette = localStorage.getItem(PALETTE_STORAGE_KEY);
    const palette: ThemePalette =
      savedPalette === "laranja" || savedPalette === "verde"
        ? savedPalette
        : "vermelho";

    const savedBgStyle = localStorage.getItem(BG_STYLE_STORAGE_KEY);
    const bgStyle: BgStyleMode = savedBgStyle === "sutil" ? "sutil" : "imersivo";

    return `${theme}|${palette}|${bgStyle}`;
  } catch {
    return DEFAULT_SNAPSHOT;
  }
}

function getServerSnapshot(): string {
  return DEFAULT_SNAPSHOT;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(
    subscribeThemeStore,
    getThemeSnapshot,
    getServerSnapshot
  );
  const [theme, palette, bgStyle] = snapshot.split("|") as [
    ThemeMode,
    ThemePalette,
    BgStyleMode,
  ];

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.setAttribute("data-palette", palette);
    document.documentElement.setAttribute("data-bg-style", bgStyle);
  }, [theme, palette, bgStyle]);

  const toggleTheme = () => {
    const nextTheme: ThemeMode = theme === "light" ? "dark" : "light";
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    emitThemeChange();
  };

  const setPalette = (newPalette: ThemePalette) => {
    localStorage.setItem(PALETTE_STORAGE_KEY, newPalette);
    emitThemeChange();
  };

  const setBgStyle = (newStyle: BgStyleMode) => {
    localStorage.setItem(BG_STYLE_STORAGE_KEY, newStyle);
    emitThemeChange();
  };

  return (
    <ThemeContext.Provider
      value={{ theme, palette, bgStyle, toggleTheme, setPalette, setBgStyle }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
