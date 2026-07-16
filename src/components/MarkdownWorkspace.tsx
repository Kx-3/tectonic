"use client";

import dynamic from "next/dynamic";
import { startTransition, useEffect, useRef, useState } from "react";
import { FloatingToolbar } from "@/components/FloatingToolbar";
import { LiveEditor, type LiveEditorApi } from "@/components/LiveEditor";
import { Toolbar } from "@/components/Toolbar";
import { useDocument } from "@/hooks/useDocument";
import { useTheme } from "@/hooks/useTheme";
import type { FormatAction } from "@/lib/blocks";

// Lazy-load modal shell; export libraries load only when a format is chosen
const ExportModal = dynamic(
  () => import("@/components/ExportModal").then((module) => module.ExportModal),
  { ssr: false },
);

function countWords(value: string): number {
  const trimmed = value.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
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

  const [exportOpen, setExportOpen] = useState(false);
  const [online, setOnline] = useState(true);
  const editorApiRef = useRef<LiveEditorApi | null>(null);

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
      if (key === "n") {
        event.preventDefault();
        createNewDocumentRef.current();
        return;
      }
      if (key === "e") {
        event.preventDefault();
        setExportOpen(true);
      }
    }

    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);

  function handleFormat(action: FormatAction) {
    editorApiRef.current?.applyFormat(action);
  }

  if (!hydrated || !activeDocument || !theme.ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas text-ink-muted">
        <p className="text-sm tracking-wide">Opening…</p>
      </div>
    );
  }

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
              "Delete this page? This only removes it from this browser.",
            )
          ) {
            deleteDocument(activeDocument.id);
          }
        }}
        onOpenExport={() => setExportOpen(true)}
        themePreference={theme.preference}
        onToggleTheme={theme.toggleTheme}
        status={status}
        online={online}
        wordCount={countWords(activeDocument.content)}
      />

      <main className="min-h-0 flex-1 overflow-auto">
        <LiveEditor
          key={activeDocument.id}
          value={activeDocument.content}
          onChange={setContent}
          onFormatReady={(api) => {
            editorApiRef.current = api;
          }}
        />
      </main>

      <FloatingToolbar onFormat={handleFormat} />

      <ExportModal
        open={exportOpen}
        title={activeDocument.title}
        content={activeDocument.content}
        onClose={() => setExportOpen(false)}
      />
    </div>
  );
}
