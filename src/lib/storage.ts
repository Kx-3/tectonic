import type {
  AppState,
  DocumentRecord,
  FolderRecord,
  ThemePreference,
} from "@/lib/types";

const APP_STATE_KEY = "tectonic:app-state";
const THEME_KEY = "tectonic:theme";
const SIDEBAR_KEY = "tectonic:sidebar-open";
const EXPANDED_FOLDERS_KEY = "tectonic:expanded-folders";

export const DEFAULT_CONTENT = `# Welcome to Tectonic

A private, offline markdown editor. Your words stay in this browser — nothing is sent to a server.

## Getting started

- Write markdown in the editor
- Preview renders live beside you
- Content autosaves locally
- Export to **PDF** or **DOCX** anytime

### Formatting cheatsheet

| Syntax | Result |
| --- | --- |
| \`**bold**\` | **bold** |
| \`*italic*\` | *italic* |
| \`# Heading\` | Heading |
| \`- item\` | List item |
| \`> quote\` | Blockquote |
| \`\\\`code\\\`\` | Inline code |

> Tip: Use \`Cmd/Ctrl + S\` to force a save, \`Cmd/Ctrl + P\` to cycle view mode, and \`Cmd/Ctrl + N\` for a new document.

\`\`\`ts
function greet(name: string) {
  return \`Hello, \${name}\`;
}
\`\`\`

Happy writing.
`;

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createDocument(
  partial?: Partial<
    Pick<DocumentRecord, "title" | "content" | "folderId">
  >,
): DocumentRecord {
  const now = Date.now();
  return {
    id: createId(),
    title: partial?.title?.trim() || "Untitled",
    content: partial?.content ?? "",
    folderId: partial?.folderId ?? null,
    createdAt: now,
    updatedAt: now,
  };
}

export function createFolder(
  partial?: Partial<Pick<FolderRecord, "name" | "parentId">>,
): FolderRecord {
  return {
    id: createId(),
    name: partial?.name?.trim() || "New folder",
    parentId: partial?.parentId ?? null,
    createdAt: Date.now(),
  };
}

export function createDefaultState(): AppState {
  const doc = createDocument({
    title: "Welcome",
    content: DEFAULT_CONTENT,
  });
  return {
    documents: [doc],
    folders: [],
    activeDocumentId: doc.id,
  };
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

function isDocumentRecord(value: unknown): value is DocumentRecord {
  if (!value || typeof value !== "object") return false;
  const doc = value as DocumentRecord & { folderId?: string | null };
  return (
    typeof doc.id === "string" &&
    typeof doc.title === "string" &&
    typeof doc.content === "string" &&
    (doc.folderId === undefined ||
      doc.folderId === null ||
      typeof doc.folderId === "string") &&
    typeof doc.createdAt === "number" &&
    typeof doc.updatedAt === "number"
  );
}

function isFolderRecord(value: unknown): value is FolderRecord {
  if (!value || typeof value !== "object") return false;
  const folder = value as FolderRecord;
  return (
    typeof folder.id === "string" &&
    typeof folder.name === "string" &&
    (folder.parentId === null || typeof folder.parentId === "string") &&
    typeof folder.createdAt === "number"
  );
}

function normalizeDocuments(
  documents: Array<DocumentRecord & { folderId?: string | null }>,
  folderIds: Set<string>,
): DocumentRecord[] {
  return documents.map((doc) => ({
    ...doc,
    folderId:
      doc.folderId && folderIds.has(doc.folderId) ? doc.folderId : null,
  }));
}

function normalizeFolders(folders: FolderRecord[]): FolderRecord[] {
  const ids = new Set(folders.map((folder) => folder.id));
  return folders.map((folder) => ({
    ...folder,
    parentId:
      folder.parentId && ids.has(folder.parentId) ? folder.parentId : null,
  }));
}

function sanitizeState(raw: unknown): AppState | null {
  if (!raw || typeof raw !== "object") return null;
  const state = raw as AppState & { folders?: unknown };
  if (
    !Array.isArray(state.documents) ||
    typeof state.activeDocumentId !== "string"
  ) {
    return null;
  }
  const rawFolders = Array.isArray(state.folders)
    ? state.folders.filter(isFolderRecord)
    : [];
  const folders = normalizeFolders(rawFolders);
  const folderIds = new Set(folders.map((folder) => folder.id));
  const documents = normalizeDocuments(
    state.documents.filter(isDocumentRecord),
    folderIds,
  );
  if (documents.length === 0) return null;
  const activeExists = documents.some(
    (doc) => doc.id === state.activeDocumentId,
  );
  return {
    documents,
    folders,
    activeDocumentId: activeExists ? state.activeDocumentId : documents[0].id,
  };
}

export function loadAppState(): AppState {
  if (!isBrowser()) return createDefaultState();
  try {
    const raw = localStorage.getItem(APP_STATE_KEY);
    if (!raw) return createDefaultState();
    const parsed = sanitizeState(JSON.parse(raw) as unknown);
    return parsed ?? createDefaultState();
  } catch {
    return createDefaultState();
  }
}

export function saveAppState(state: AppState): void {
  if (!isBrowser()) return;
  localStorage.setItem(APP_STATE_KEY, JSON.stringify(state));
}

export function loadThemePreference(): ThemePreference {
  if (!isBrowser()) return "system";
  const value = localStorage.getItem(THEME_KEY);
  if (value === "light" || value === "dark" || value === "system") {
    return value;
  }
  return "system";
}

export function saveThemePreference(theme: ThemePreference): void {
  if (!isBrowser()) return;
  localStorage.setItem(THEME_KEY, theme);
}

export function loadSidebarOpen(): boolean {
  if (!isBrowser()) return true;
  const value = localStorage.getItem(SIDEBAR_KEY);
  if (value === "false") return false;
  return true;
}

export function saveSidebarOpen(open: boolean): void {
  if (!isBrowser()) return;
  localStorage.setItem(SIDEBAR_KEY, open ? "true" : "false");
}

export function loadExpandedFolderIds(): Set<string> {
  if (!isBrowser()) return new Set();
  try {
    const raw = localStorage.getItem(EXPANDED_FOLDERS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((id): id is string => typeof id === "string"));
  } catch {
    return new Set();
  }
}

export function saveExpandedFolderIds(ids: Set<string>): void {
  if (!isBrowser()) return;
  localStorage.setItem(EXPANDED_FOLDERS_KEY, JSON.stringify([...ids]));
}

export function getActiveDocument(state: AppState): DocumentRecord {
  return (
    state.documents.find((doc) => doc.id === state.activeDocumentId) ??
    state.documents[0]
  );
}

export function extractTitleFromMarkdown(content: string): string {
  const heading = content.match(/^#\s+(.+)$/m);
  if (heading?.[1]) {
    return heading[1].trim().slice(0, 80);
  }
  const firstLine = content
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.length > 0);
  return firstLine?.replace(/^#+\s*/, "").slice(0, 80) || "Untitled";
}
