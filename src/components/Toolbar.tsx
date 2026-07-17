"use client";

import {
  Check,
  CloudOff,
  FileDown,
  FilePlus2,
  LoaderCircle,
  PanelLeft,
  Trash2,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { SaveStatus, ThemePreference } from "@/lib/types";

type ToolbarProps = {
  title: string;
  onTitleChange: (title: string) => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onNewDocument: () => void;
  onDeleteDocument: () => void;
  onOpenExport: () => void;
  themePreference: ThemePreference;
  onToggleTheme: () => void;
  status: SaveStatus;
  online: boolean;
  wordCount: number;
};

function StatusIndicator({
  status,
  online,
  wordCount,
}: {
  status: SaveStatus;
  online: boolean;
  wordCount: number;
}) {
  return (
    <div className="flex items-center gap-3 text-xs text-ink-muted">
      <span className="hidden sm:inline">
        {wordCount} {wordCount === 1 ? "word" : "words"}
      </span>
      {!online && (
        <span className="inline-flex items-center gap-1.5" title="Offline">
          <CloudOff className="size-3.5" aria-hidden />
          <span className="hidden sm:inline">Offline</span>
        </span>
      )}
      {status === "saving" && (
        <span className="inline-flex items-center gap-1.5" aria-live="polite">
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
          <span className="hidden sm:inline">Saving</span>
        </span>
      )}
      {status === "saved" && (
        <span className="inline-flex items-center gap-1.5" aria-live="polite">
          <Check className="size-3.5" aria-hidden />
          <span className="hidden sm:inline">Saved</span>
        </span>
      )}
      {status === "error" && (
        <span
          className="text-rose-700 dark:text-rose-300"
          aria-live="assertive"
        >
          Save failed
        </span>
      )}
    </div>
  );
}

export function Toolbar({
  title,
  onTitleChange,
  sidebarOpen,
  onToggleSidebar,
  onNewDocument,
  onDeleteDocument,
  onOpenExport,
  themePreference,
  onToggleTheme,
  status,
  online,
  wordCount,
}: ToolbarProps) {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-edge/70 bg-canvas/80 backdrop-blur-md">
      <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-2.5 sm:px-8">
        <div className="flex min-w-0 items-center gap-2 justify-self-start">
          <IconButton
            label={sidebarOpen ? "Hide files sidebar" : "Show files sidebar"}
            onClick={onToggleSidebar}
          >
            <PanelLeft className="size-4" aria-hidden />
          </IconButton>

          <span className="hidden font-display text-base tracking-tight text-ink sm:inline">
            Tectonic
          </span>
        </div>

        <input
          type="text"
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
          className="w-full max-w-[min(20rem,42vw)] truncate rounded-md border border-transparent bg-transparent px-2 py-1 text-center text-sm font-medium text-ink outline-none placeholder:text-ink-muted/50 hover:bg-surface-hover/50 focus-visible:bg-surface focus-visible:ring-2 focus-visible:ring-accent/25 sm:max-w-xs"
          aria-label="Document title"
          placeholder="Untitled"
        />

        <div className="flex min-w-0 items-center justify-end gap-1 justify-self-end sm:gap-2">
          <StatusIndicator
            status={status}
            online={online}
            wordCount={wordCount}
          />

          <IconButton label="New page" onClick={onNewDocument}>
            <FilePlus2 className="size-4" aria-hidden />
          </IconButton>
          <IconButton
            label="Delete page"
            onClick={onDeleteDocument}
            tone="danger"
          >
            <Trash2 className="size-4" aria-hidden />
          </IconButton>
          <IconButton label="Export" onClick={onOpenExport}>
            <FileDown className="size-4" aria-hidden />
          </IconButton>
          <ThemeToggle preference={themePreference} onToggle={onToggleTheme} />
        </div>
      </div>
    </header>
  );
}

function IconButton({
  label,
  onClick,
  children,
  tone = "default",
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  tone?: "default" | "danger";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`inline-flex size-8 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
        tone === "danger" ? "hover:text-rose-700 dark:hover:text-rose-300" : ""
      }`}
    >
      {children}
    </button>
  );
}
