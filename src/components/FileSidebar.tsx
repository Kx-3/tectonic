"use client";

import {
  ChevronDown,
  ChevronRight,
  FilePlus2,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import {
  memo,
  startTransition,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { buildFileTree, type FileTreeNode } from "@/lib/file-tree";
import {
  loadExpandedFolderIds,
  saveExpandedFolderIds,
} from "@/lib/storage";
import type { DocumentRecord, FolderRecord } from "@/lib/types";

type FileSidebarProps = {
  open: boolean;
  onClose: () => void;
  documents: DocumentRecord[];
  folders: FolderRecord[];
  activeDocumentId: string;
  onSelectDocument: (id: string) => void;
  onNewDocument: (folderId?: string | null) => void;
  onNewFolder: (name: string, parentId?: string | null) => string;
  onRenameFolder: (id: string, name: string) => void;
  onDeleteFolder: (id: string) => void;
};

type FolderRowProps = {
  folder: FolderRecord;
  depth: number;
  expanded: boolean;
  onToggle: (id: string) => void;
  children: React.ReactNode;
  onNewDocument: (folderId: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
};

const FolderRow = memo(function FolderRow({
  folder,
  depth,
  expanded,
  onToggle,
  children,
  onNewDocument,
  onRename,
  onDelete,
}: FolderRowProps) {
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState(folder.name);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (renaming) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [renaming]);

  function commitRename() {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== folder.name) {
      onRename(folder.id, trimmed);
    } else {
      setDraftName(folder.name);
    }
    setRenaming(false);
  }

  return (
    <div>
      <div
        className="group flex items-center gap-0.5 rounded-md pr-1 hover:bg-surface-hover"
        style={{ paddingLeft: `${depth * 12 + 4}px` }}
      >
        <button
          type="button"
          onClick={() => onToggle(folder.id)}
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-ink-muted hover:text-ink"
          aria-expanded={expanded}
          aria-label={expanded ? `Collapse ${folder.name}` : `Expand ${folder.name}`}
        >
          {expanded ? (
            <ChevronDown className="size-3.5" aria-hidden />
          ) : (
            <ChevronRight className="size-3.5" aria-hidden />
          )}
        </button>

        {renaming ? (
          <input
            ref={inputRef}
            value={draftName}
            onChange={(event) => setDraftName(event.target.value)}
            onBlur={commitRename}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commitRename();
              }
              if (event.key === "Escape") {
                setDraftName(folder.name);
                setRenaming(false);
              }
            }}
            className="min-w-0 flex-1 rounded border border-edge bg-surface px-2 py-1 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent/30"
            aria-label="Folder name"
          />
        ) : (
          <button
            type="button"
            onClick={() => onToggle(folder.id)}
            className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left text-sm text-ink"
          >
            {expanded ? (
              <FolderOpen className="size-4 shrink-0 text-ink-muted" aria-hidden />
            ) : (
              <Folder className="size-4 shrink-0 text-ink-muted" aria-hidden />
            )}
            <span className="truncate">{folder.name}</span>
          </button>
        )}

        {!renaming && (
          <div className="flex shrink-0 items-center opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            <SidebarIconButton
              label={`New file in ${folder.name}`}
              onClick={() => onNewDocument(folder.id)}
            >
              <FilePlus2 className="size-3.5" aria-hidden />
            </SidebarIconButton>
            <SidebarIconButton
              label={`Rename ${folder.name}`}
              onClick={() => {
                setDraftName(folder.name);
                setRenaming(true);
              }}
            >
              <Pencil className="size-3.5" aria-hidden />
            </SidebarIconButton>
            <SidebarIconButton
              label={`Delete ${folder.name}`}
              onClick={() => {
                if (
                  window.confirm(
                    `Delete folder "${folder.name}"? Files inside will move to the root.`,
                  )
                ) {
                  onDelete(folder.id);
                }
              }}
              tone="danger"
            >
              <Trash2 className="size-3.5" aria-hidden />
            </SidebarIconButton>
          </div>
        )}
      </div>

      {expanded ? children : null}
    </div>
  );
});

type DocumentRowProps = {
  document: DocumentRecord;
  depth: number;
  active: boolean;
  onSelect: (id: string) => void;
};

const DocumentRow = memo(function DocumentRow({
  document,
  depth,
  active,
  onSelect,
}: DocumentRowProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(document.id)}
      className={`flex w-full items-center gap-2 rounded-md py-1.5 pr-2 text-left text-sm transition-colors ${
        active
          ? "bg-accent/12 font-medium text-ink"
          : "text-ink-muted hover:bg-surface-hover hover:text-ink"
      }`}
      style={{ paddingLeft: `${depth * 12 + 32}px` }}
      aria-current={active ? "page" : undefined}
    >
      <FileText className="size-4 shrink-0" aria-hidden />
      <span className="truncate">{document.title || "Untitled"}</span>
    </button>
  );
});

function SidebarIconButton({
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
      className={`inline-flex size-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
        tone === "danger" ? "hover:text-rose-700 dark:hover:text-rose-300" : ""
      }`}
    >
      {children}
    </button>
  );
}

function TreeNodes({
  nodes,
  depth,
  expandedIds,
  activeDocumentId,
  onToggleFolder,
  onSelectDocument,
  onNewDocument,
  onRenameFolder,
  onDeleteFolder,
}: {
  nodes: FileTreeNode[];
  depth: number;
  expandedIds: Set<string>;
  activeDocumentId: string;
  onToggleFolder: (id: string) => void;
  onSelectDocument: (id: string) => void;
  onNewDocument: (folderId: string) => void;
  onRenameFolder: (id: string, name: string) => void;
  onDeleteFolder: (id: string) => void;
}) {
  return (
    <>
      {nodes.map((node) => {
        if (node.kind === "document") {
          return (
            <DocumentRow
              key={node.document.id}
              document={node.document}
              depth={depth}
              active={node.document.id === activeDocumentId}
              onSelect={onSelectDocument}
            />
          );
        }

        const expanded = expandedIds.has(node.folder.id);
        return (
          <FolderRow
            key={node.folder.id}
            folder={node.folder}
            depth={depth}
            expanded={expanded}
            onToggle={onToggleFolder}
            onNewDocument={onNewDocument}
            onRename={onRenameFolder}
            onDelete={onDeleteFolder}
          >
            <TreeNodes
              nodes={node.children}
              depth={depth + 1}
              expandedIds={expandedIds}
              activeDocumentId={activeDocumentId}
              onToggleFolder={onToggleFolder}
              onSelectDocument={onSelectDocument}
              onNewDocument={onNewDocument}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
            />
          </FolderRow>
        );
      })}
    </>
  );
}

export function FileSidebar({
  open,
  onClose,
  documents,
  folders,
  activeDocumentId,
  onSelectDocument,
  onNewDocument,
  onNewFolder,
  onRenameFolder,
  onDeleteFolder,
}: FileSidebarProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [folderDraft, setFolderDraft] = useState("");
  const folderInputRef = useRef<HTMLInputElement>(null);

  const tree = useMemo(
    () => buildFileTree(folders, documents),
    [folders, documents],
  );

  useEffect(() => {
    setExpandedIds(loadExpandedFolderIds());
  }, []);

  useEffect(() => {
    if (creatingFolder) {
      folderInputRef.current?.focus();
    }
  }, [creatingFolder]);

  useEffect(() => {
    const activeDoc = documents.find((doc) => doc.id === activeDocumentId);
    if (!activeDoc?.folderId) return;
    setExpandedIds((prev) => {
      if (prev.has(activeDoc.folderId as string)) return prev;
      const next = new Set(prev);
      let current: string | null = activeDoc.folderId;
      while (current) {
        next.add(current);
        const parent = folders.find((folder) => folder.id === current);
        current = parent?.parentId ?? null;
      }
      saveExpandedFolderIds(next);
      return next;
    });
  }, [activeDocumentId, documents, folders]);

  function toggleFolder(id: string) {
    startTransition(() => {
      setExpandedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        saveExpandedFolderIds(next);
        return next;
      });
    });
  }

  function handleSelectDocument(id: string) {
    startTransition(() => {
      onSelectDocument(id);
      if (window.matchMedia("(max-width: 767px)").matches) {
        onClose();
      }
    });
  }

  function commitNewFolder() {
    const trimmed = folderDraft.trim();
    if (trimmed) {
      const folderId = onNewFolder(trimmed);
      startTransition(() => {
        setExpandedIds((prev) => {
          const next = new Set(prev);
          next.add(folderId);
          saveExpandedFolderIds(next);
          return next;
        });
      });
    }
    setFolderDraft("");
    setCreatingFolder(false);
  }

  if (!open) return null;

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-40 bg-black/20 md:hidden"
        aria-label="Close sidebar"
        onClick={onClose}
      />

      <aside
        className="fixed inset-y-0 left-0 z-50 flex w-[min(17.5rem,85vw)] flex-col border-r border-edge/70 bg-canvas md:static md:z-auto md:shrink-0"
        aria-label="Files"
      >
        <div className="flex items-center justify-between gap-2 border-b border-edge/70 px-3 py-2.5">
          <h2 className="font-display text-sm tracking-tight text-ink">Files</h2>
          <div className="flex items-center gap-0.5">
            <SidebarIconButton
              label="New file"
              onClick={() => onNewDocument(null)}
            >
              <FilePlus2 className="size-4" aria-hidden />
            </SidebarIconButton>
            <SidebarIconButton
              label="New folder"
              onClick={() => {
                setCreatingFolder(true);
                setFolderDraft("");
              }}
            >
              <FolderPlus className="size-4" aria-hidden />
            </SidebarIconButton>
            <span className="md:hidden">
              <SidebarIconButton label="Close sidebar" onClick={onClose}>
                <X className="size-4" aria-hidden />
              </SidebarIconButton>
            </span>
          </div>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
          {tree.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-ink-muted">
              No files yet. Create one to get started.
            </p>
          ) : (
            <TreeNodes
              nodes={tree}
              depth={0}
              expandedIds={expandedIds}
              activeDocumentId={activeDocumentId}
              onToggleFolder={toggleFolder}
              onSelectDocument={handleSelectDocument}
              onNewDocument={(folderId) => onNewDocument(folderId)}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
            />
          )}

          {creatingFolder ? (
            <div className="mt-2 px-1">
              <input
                ref={folderInputRef}
                value={folderDraft}
                onChange={(event) => setFolderDraft(event.target.value)}
                onBlur={commitNewFolder}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    commitNewFolder();
                  }
                  if (event.key === "Escape") {
                    setFolderDraft("");
                    setCreatingFolder(false);
                  }
                }}
                placeholder="Folder name"
                className="w-full rounded-md border border-edge bg-surface px-2.5 py-1.5 text-sm text-ink outline-none placeholder:text-ink-muted/60 focus-visible:ring-2 focus-visible:ring-accent/30"
                aria-label="New folder name"
              />
            </div>
          ) : null}
        </nav>
      </aside>
    </>
  );
}
