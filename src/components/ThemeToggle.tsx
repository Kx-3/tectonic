"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import type { ThemePreference } from "@/lib/types";

type ThemeToggleProps = {
  preference: ThemePreference;
  onToggle: () => void;
};

export function ThemeToggle({ preference, onToggle }: ThemeToggleProps) {
  const label =
    preference === "dark"
      ? "Dark theme"
      : preference === "light"
        ? "Light theme"
        : "System theme";

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`Theme: ${label}. Click to change.`}
      title={label}
      className="inline-flex size-9 items-center justify-center rounded-md border border-edge bg-surface text-ink transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      {preference === "dark" ? (
        <Moon className="size-4" aria-hidden />
      ) : preference === "light" ? (
        <Sun className="size-4" aria-hidden />
      ) : (
        <Monitor className="size-4" aria-hidden />
      )}
    </button>
  );
}
