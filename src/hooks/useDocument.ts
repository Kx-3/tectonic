"use client";

import { useEffect, useState } from "react";
import { useAutosave } from "@/hooks/useAutosave";
import {
  createDocument,
  extractTitleFromMarkdown,
  getActiveDocument,
  loadAppState,
  saveAppState,
} from "@/lib/storage";
import type { AppState, DocumentRecord, SaveStatus } from "@/lib/types";

/**
 * Multi-document local storage model. Each document persists independently
 * inside a single app-state blob in localStorage.
 */
export function useDocument() {
  const [state, setState] = useState<AppState | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(loadAppState());
    setHydrated(true);
  }, []);

  const activeDocument: DocumentRecord | null = state
    ? getActiveDocument(state)
    : null;

  const { status, lastSavedAt, flush } = useAutosave({
    value: state,
    enabled: hydrated && state !== null,
    onSave: (next) => {
      if (!next) return;
      saveAppState(next);
    },
  });

  function updateActive(
    updater: (doc: DocumentRecord) => DocumentRecord,
  ): void {
    setState((prev) => {
      if (!prev) return prev;
      const documents = prev.documents.map((doc) =>
        doc.id === prev.activeDocumentId
          ? updater({ ...doc, updatedAt: Date.now() })
          : doc,
      );
      return { ...prev, documents };
    });
  }

  function setContent(content: string): void {
    updateActive((doc) => {
      const inferred = extractTitleFromMarkdown(content);
      const shouldUpdateTitle =
        doc.title === "Untitled" ||
        doc.title === "Welcome" ||
        doc.title === extractTitleFromMarkdown(doc.content);
      return {
        ...doc,
        content,
        title: shouldUpdateTitle ? inferred : doc.title,
      };
    });
  }

  function setTitle(title: string): void {
    updateActive((doc) => ({
      ...doc,
      title: title.trim() || "Untitled",
    }));
  }

  function createNewDocument(): void {
    const doc = createDocument({ title: "Untitled", content: "" });
    setState((prev) => {
      const base = prev ?? loadAppState();
      return {
        documents: [doc, ...base.documents],
        activeDocumentId: doc.id,
      };
    });
  }

  function selectDocument(id: string): void {
    setState((prev) => {
      if (!prev) return prev;
      if (!prev.documents.some((doc) => doc.id === id)) return prev;
      return { ...prev, activeDocumentId: id };
    });
  }

  function deleteDocument(id: string): void {
    setState((prev) => {
      if (!prev) return prev;
      if (prev.documents.length <= 1) {
        const replacement = createDocument({ title: "Untitled", content: "" });
        return {
          documents: [replacement],
          activeDocumentId: replacement.id,
        };
      }
      const documents = prev.documents.filter((doc) => doc.id !== id);
      const activeDocumentId =
        prev.activeDocumentId === id ? documents[0].id : prev.activeDocumentId;
      return { documents, activeDocumentId };
    });
  }

  return {
    hydrated,
    documents: state?.documents ?? [],
    activeDocument,
    status: (hydrated ? status : "idle") as SaveStatus,
    lastSavedAt,
    flush,
    setContent,
    setTitle,
    createNewDocument,
    selectDocument,
    deleteDocument,
  };
}
