export type ThemePreference = "light" | "dark" | "system";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

export type ExportFormat = "pdf" | "docx" | "html" | "markdown";

export interface DocumentRecord {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
}

export interface AppState {
  documents: DocumentRecord[];
  activeDocumentId: string;
}

export interface ExportResult {
  filename: string;
  blob: Blob;
}
