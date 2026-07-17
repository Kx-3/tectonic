"use client";

import { useEffect, useState } from "react";
import { useAutosave } from "@/hooks/useAutosave";
import {
  createDocument,
  createFolder,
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

  function createNewDocument(folderId: string | null = null): string {
    const doc = createDocument({ title: "Untitled", content: "", folderId });
    setState((prev) => {
      const base = prev ?? loadAppState();
      return {
        ...base,
        documents: [doc, ...base.documents],
        activeDocumentId: doc.id,
      };
    });
    return doc.id;
  }

  function createNewFolder(
    name: string,
    parentId: string | null = null,
  ): string {
    const folder = createFolder({ name, parentId });
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        folders: [...prev.folders, folder],
      };
    });
    return folder.id;
  }

  function renameFolder(id: string, name: string): void {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        folders: prev.folders.map((folder) =>
          folder.id === id ? { ...folder, name: trimmed } : folder,
        ),
      };
    });
  }

  function deleteFolder(id: string): void {
    setState((prev) => {
      if (!prev) return prev;
      const childFolderIds = new Set<string>();
      const stack = [id];
      while (stack.length > 0) {
        const current = stack.pop();
        if (!current) continue;
        childFolderIds.add(current);
        for (const folder of prev.folders) {
          if (folder.parentId === current) {
            stack.push(folder.id);
          }
        }
      }

      const folders = prev.folders.filter(
        (folder) => !childFolderIds.has(folder.id),
      );
      const documents = prev.documents.map((doc) =>
        doc.folderId && childFolderIds.has(doc.folderId)
          ? { ...doc, folderId: null }
          : doc,
      );
      return { ...prev, folders, documents };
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
          folders: prev.folders,
          activeDocumentId: replacement.id,
        };
      }
      const documents = prev.documents.filter((doc) => doc.id !== id);
      const activeDocumentId =
        prev.activeDocumentId === id ? documents[0].id : prev.activeDocumentId;
      return { ...prev, documents, activeDocumentId };
    });
  }

  return {
    hydrated,
    documents: state?.documents ?? [],
    folders: state?.folders ?? [],
    activeDocument,
    status: (hydrated ? status : "idle") as SaveStatus,
    lastSavedAt,
    flush,
    setContent,
    setTitle,
    createNewDocument,
    createNewFolder,
    renameFolder,
    deleteFolder,
    selectDocument,
    deleteDocument,
  };
}
