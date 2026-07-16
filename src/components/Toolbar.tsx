"use client";

import {
  Check,
  CloudOff,
  FileDown,
  FilePlus2,
  FileText,
  LoaderCircle,
  PanelLeft,
  PanelRight,
  PanelsTopLeft,
  Trash2,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import type {
  DocumentRecord,
  SaveStatus,
  ThemePreference,
  ViewMode,
} from "@/lib/types";

type ToolbarProps = {
  title: string;
  onTitleChange: (title: string) => void;
  documents: DocumentRecord[];
  activeDocumentId: string;
  onSelectDocument: (id: string) => void;
  onNewDocument: () => void;
  onDeleteDocument: () => void;
  onExportPdf: () => void;
  onExportDocx: () => void;
  onExportHtml?: () => void;
  exporting: boolean;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  themePreference: ThemePreference;
  onToggleTheme: () => void;
  status: SaveStatus;
  online: boolean;
};

function StatusIndicator({
  status,
  online,
}: {
  status: SaveStatus;
  online: boolean;
}) {
  return (
    <div className="flex items-center gap-3 text-xs text-ink-muted">
      {!online && (
        <span className="inline-flex items-center gap-1.5" title="Offline">
          <CloudOff className="size-3.5" aria-hidden />
          <span>Offline</span>
        </span>
      )}
      {status === "saving" && (
        <span className="inline-flex items-center gap-1.5" aria-live="polite">
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
          Saving
        </span>
      )}
      {status === "saved" && (
        <span className="inline-flex items-center gap-1.5" aria-live="polite">
          <Check className="size-3.5" aria-hidden />
          Saved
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
  documents,
  activeDocumentId,
  onSelectDocument,
  onNewDocument,
  onDeleteDocument,
  onExportPdf,
  onExportDocx,
  onExportHtml,
  exporting,
  viewMode,
  onViewModeChange,
  themePreference,
  onToggleTheme,
  status,
  online,
}: ToolbarProps) {
  return (
    <header className="border-b border-edge bg-canvas/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-3 px-3 py-3 sm:px-5 lg:px-8">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex shrink-0 items-baseline gap-2">
              <span className="font-display text-lg tracking-tight text-ink">
                Tectonic
              </span>
              <span className="hidden text-[0.65rem] tracking-[0.18em] text-ink-muted uppercase sm:inline">
                Local
              </span>
            </div>
            <input
              type="text"
              value={title}
              onChange={(event) => onTitleChange(event.target.value)}
              className="min-w-0 flex-1 truncate rounded-md border border-transparent bg-transparent px-2 py-1 text-sm text-ink outline-none transition-colors hover:border-edge focus-visible:border-edge focus-visible:ring-2 focus-visible:ring-accent/30"
              aria-label="Document title"
              placeholder="Untitled"
            />
          </div>

          <StatusIndicator status={status} online={online} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="document-switcher">
            Switch document
          </label>
          <select
            id="document-switcher"
            value={activeDocumentId}
            onChange={(event) => onSelectDocument(event.target.value)}
            className="max-w-[10rem] truncate rounded-md border border-edge bg-surface px-2 py-1.5 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent/30 sm:max-w-[14rem]"
          >
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.title || "Untitled"}
              </option>
            ))}
          </select>

          <IconButton label="New document" onClick={onNewDocument}>
            <FilePlus2 className="size-4" aria-hidden />
          </IconButton>

          <IconButton
            label="Delete document"
            onClick={onDeleteDocument}
            tone="danger"
          >
            <Trash2 className="size-4" aria-hidden />
          </IconButton>

          <div className="mx-1 hidden h-5 w-px bg-edge sm:block" aria-hidden />

          <fieldset className="m-0 inline-flex min-w-0 rounded-md border border-edge bg-surface p-0.5">
            <legend className="sr-only">View mode</legend>
            <ViewButton
              active={viewMode === "editor"}
              label="Editor only"
              onClick={() => onViewModeChange("editor")}
            >
              <PanelLeft className="size-4" aria-hidden />
            </ViewButton>
            <ViewButton
              active={viewMode === "split"}
              label="Split view"
              onClick={() => onViewModeChange("split")}
            >
              <PanelsTopLeft className="size-4" aria-hidden />
            </ViewButton>
            <ViewButton
              active={viewMode === "preview"}
              label="Preview only"
              onClick={() => onViewModeChange("preview")}
            >
              <PanelRight className="size-4" aria-hidden />
            </ViewButton>
          </fieldset>

          <div className="ms-auto flex flex-wrap items-center gap-2">
            <ActionButton
              onClick={onExportPdf}
              disabled={exporting}
              label="Export PDF"
            >
              <FileDown className="size-4" aria-hidden />
              <span className="hidden sm:inline">PDF</span>
            </ActionButton>
            <ActionButton
              onClick={onExportDocx}
              disabled={exporting}
              label="Export DOCX"
            >
              <FileText className="size-4" aria-hidden />
              <span className="hidden sm:inline">DOCX</span>
            </ActionButton>
            {onExportHtml && (
              <ActionButton
                onClick={onExportHtml}
                disabled={exporting}
                label="Export HTML"
                subtle
              >
                HTML
              </ActionButton>
            )}
            <ThemeToggle
              preference={themePreference}
              onToggle={onToggleTheme}
            />
          </div>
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
      className={`inline-flex size-9 items-center justify-center rounded-md border border-edge bg-surface text-ink transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
        tone === "danger"
          ? "hover:border-rose-300 hover:text-rose-700 dark:hover:border-rose-800 dark:hover:text-rose-300"
          : ""
      }`}
    >
      {children}
    </button>
  );
}

function ActionButton({
  label,
  onClick,
  disabled,
  children,
  subtle,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  subtle?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-50 ${
        subtle
          ? "border border-edge bg-surface text-ink hover:bg-surface-hover"
          : "bg-accent text-accent-fg hover:bg-accent-hover"
      }`}
    >
      {children}
    </button>
  );
}

function ViewButton({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={`inline-flex size-8 items-center justify-center rounded-[5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
        active
          ? "bg-ink/90 text-canvas"
          : "text-ink-muted hover:bg-surface-hover hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}
