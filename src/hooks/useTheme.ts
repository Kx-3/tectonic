"use client";

import { useEffect, useState } from "react";
import { loadThemePreference, saveThemePreference } from "@/lib/storage";
import type { ThemePreference } from "@/lib/types";

function getSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function resolveTheme(preference: ThemePreference): "light" | "dark" {
  return preference === "system" ? getSystemTheme() : preference;
}

function applyThemeClass(resolved: "light" | "dark"): void {
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.style.colorScheme = resolved;
}

/**
 * Persists theme preference locally and syncs the `dark` class on <html>.
 */
export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>("system");
  const [resolved, setResolved] = useState<"light" | "dark">("light");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = loadThemePreference();
    const next = resolveTheme(stored);
    setPreference(stored);
    setResolved(next);
    applyThemeClass(next);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (preference !== "system") return;
      const next = getSystemTheme();
      setResolved(next);
      applyThemeClass(next);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [preference, ready]);

  function setTheme(next: ThemePreference) {
    setPreference(next);
    saveThemePreference(next);
    const resolvedNext = resolveTheme(next);
    setResolved(resolvedNext);
    applyThemeClass(resolvedNext);
  }

  function toggleTheme() {
    const order: ThemePreference[] = ["light", "dark", "system"];
    const index = order.indexOf(preference);
    setTheme(order[(index + 1) % order.length]);
  }

  return {
    preference,
    resolved,
    ready,
    setTheme,
    toggleTheme,
    isDark: resolved === "dark",
  };
}
