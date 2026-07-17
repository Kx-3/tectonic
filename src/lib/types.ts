export type ThemePreference = "light" | "dark" | "system";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

export type ExportFormat = "pdf" | "docx" | "html" | "markdown";

export interface DocumentRecord {
  id: string;
  title: string;
  content: string;
  folderId: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface FolderRecord {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: number;
}

export interface AppState {
  documents: DocumentRecord[];
  folders: FolderRecord[];
  activeDocumentId: string;
}

export interface ExportResult {
  filename: string;
  blob: Blob;
}
