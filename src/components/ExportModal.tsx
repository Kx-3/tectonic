"use client";

import { FileCode2, FileDown, FileText, LoaderCircle, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { ExportFormat } from "@/lib/types";

type ExportModalProps = {
  open: boolean;
  title: string;
  content: string;
  onClose: () => void;
};

const FORMATS: {
  id: ExportFormat;
  label: string;
  description: string;
  icon: React.ReactNode;
}[] = [
  {
    id: "pdf",
    label: "PDF",
    description: "Portable document for sharing and printing",
    icon: <FileDown className="size-5" aria-hidden />,
  },
  {
    id: "docx",
    label: "Word (DOCX)",
    description: "Editable Microsoft Word document",
    icon: <FileText className="size-5" aria-hidden />,
  },
  {
    id: "html",
    label: "HTML",
    description: "Standalone webpage with styled markup",
    icon: <FileCode2 className="size-5" aria-hidden />,
  },
  {
    id: "markdown",
    label: "Markdown",
    description: "Plain .md source file",
    icon: <FileCode2 className="size-5" aria-hidden />,
  },
];

export function ExportModal({
  open,
  title,
  content,
  onClose,
}: ExportModalProps) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setBusy(null);
    closeRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleExport(format: ExportFormat) {
    setError(null);
    setBusy(format);
    try {
      // Conditional load — keep jspdf/docx out of the initial bundle
      const { exportDocument } = await import("@/lib/export");
      await exportDocument(format, content, title);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Export failed. Please try again.",
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        type="button"
        className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]"
        aria-label="Close export dialog"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-10 w-full max-w-md rounded-t-2xl border border-edge bg-surface p-5 shadow-xl sm:rounded-2xl sm:p-6"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="text-lg font-medium text-ink">
              Export
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Download a copy of this page. Everything stays on your device.
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex size-8 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <ul className="flex flex-col gap-2">
          {FORMATS.map((format) => {
            const isBusy = busy === format.id;
            return (
              <li key={format.id}>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void handleExport(format.id)}
                  className="flex w-full items-center gap-3 rounded-xl border border-edge bg-canvas/50 px-3 py-3 text-left transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="inline-flex size-10 items-center justify-center rounded-lg bg-surface text-ink">
                    {isBusy ? (
                      <LoaderCircle
                        className="size-5 animate-spin"
                        aria-hidden
                      />
                    ) : (
                      format.icon
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-ink">
                      {format.label}
                    </span>
                    <span className="block text-xs text-ink-muted">
                      {format.description}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {error && (
          <p
            className="mt-3 text-sm text-rose-700 dark:text-rose-300"
            role="alert"
          >
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
