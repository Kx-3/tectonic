"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import { Editor } from "@/components/Editor";
import { Preview } from "@/components/Preview";
import { StatusBar } from "@/components/StatusBar";
import { Toolbar } from "@/components/Toolbar";
import { useDocument } from "@/hooks/useDocument";
import { useTheme } from "@/hooks/useTheme";
import { exportDocument } from "@/lib/export";
import type { ViewMode } from "@/lib/types";

function countWords(value: string): number {
  const trimmed = value.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function nextViewMode(mode: ViewMode): ViewMode {
  if (mode === "split") return "editor";
  if (mode === "editor") return "preview";
  return "split";
}

export function MarkdownWorkspace() {
  const theme = useTheme();
  const {
    hydrated,
    documents,
    activeDocument,
    status,
    flush,
    setContent,
    setTitle,
    createNewDocument,
    selectDocument,
    deleteDocument,
  } = useDocument();

  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [online, setOnline] = useState(true);

  const flushRef = useRef(flush);
  const createNewDocumentRef = useRef(createNewDocument);
  flushRef.current = flush;
  createNewDocumentRef.current = createNewDocument;

  useEffect(() => {
    setOnline(navigator.onLine);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    function onShortcut(event: KeyboardEvent) {
      const meta = event.metaKey || event.ctrlKey;
      if (!meta) return;

      const key = event.key.toLowerCase();
      if (key === "s") {
        event.preventDefault();
        void flushRef.current();
        return;
      }
      if (key === "p") {
        event.preventDefault();
        setViewMode((mode) => nextViewMode(mode));
        return;
      }
      if (key === "n") {
        event.preventDefault();
        createNewDocumentRef.current();
      }
    }

    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);

  async function handleExport(format: "pdf" | "docx" | "html") {
    if (!activeDocument) return;
    setExportError(null);
    setExporting(true);
    try {
      await exportDocument(
        format,
        activeDocument.content,
        activeDocument.title,
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Export failed. Please try again.";
      setExportError(message);
    } finally {
      setExporting(false);
    }
  }

  if (!hydrated || !activeDocument || !theme.ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas text-ink-muted">
        <p className="font-serif text-sm tracking-wide">Opening your desk…</p>
      </div>
    );
  }

  const showEditor = viewMode === "split" || viewMode === "editor";
  const showPreview = viewMode === "split" || viewMode === "preview";

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <Toolbar
        title={activeDocument.title}
        onTitleChange={(title) => {
          startTransition(() => setTitle(title));
        }}
        documents={documents}
        activeDocumentId={activeDocument.id}
        onSelectDocument={selectDocument}
        onNewDocument={createNewDocument}
        onDeleteDocument={() => {
          if (
            window.confirm(
              "Delete this document? This only removes it from this browser.",
            )
          ) {
            deleteDocument(activeDocument.id);
          }
        }}
        onExportPdf={() => void handleExport("pdf")}
        onExportDocx={() => void handleExport("docx")}
        onExportHtml={() => void handleExport("html")}
        exporting={exporting}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        themePreference={theme.preference}
        onToggleTheme={theme.toggleTheme}
        status={status}
        online={online}
      />

      {exportError && (
        <div
          role="alert"
          className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
        >
          {exportError}
        </div>
      )}

      <main className="mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col md:flex-row">
        {showEditor && (
          <div
            className={`flex min-h-0 min-w-0 flex-1 flex-col ${
              showPreview
                ? "border-b border-edge md:border-r md:border-b-0"
                : ""
            }`}
          >
            <Editor value={activeDocument.content} onChange={setContent} />
          </div>
        )}
        {showPreview && (
          <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-surface/40">
            <Preview content={activeDocument.content} />
          </div>
        )}
      </main>

      <StatusBar
        status={status}
        online={online}
        wordCount={countWords(activeDocument.content)}
      />
    </div>
  );
}
