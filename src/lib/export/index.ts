import { downloadBlob } from "@/lib/download";
import { exportToDocx } from "@/lib/export/docx";
import { exportToPdf } from "@/lib/export/pdf";
import { renderMarkdown, slugifyFilename } from "@/lib/markdown";
import type { ExportFormat } from "@/lib/types";

export type { ExportFormat };

/**
 * Export orchestration: transform → generate → download.
 * All formats run entirely in the browser.
 */
export async function exportDocument(
  format: ExportFormat,
  content: string,
  title: string,
): Promise<void> {
  const safeTitle = title.trim() || "Untitled";

  switch (format) {
    case "pdf": {
      const result = await exportToPdf(content, safeTitle);
      downloadBlob(result.blob, result.filename);
      return;
    }
    case "docx": {
      const result = await exportToDocx(content, safeTitle);
      downloadBlob(result.blob, result.filename);
      return;
    }
    case "html": {
      const body = renderMarkdown(content);
      const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(safeTitle)}</title>
<style>
  body { font-family: Georgia, serif; max-width: 42rem; margin: 2rem auto; padding: 0 1rem; line-height: 1.6; color: #1a1a1a; }
  pre { background: #f4f4f5; padding: 1rem; overflow-x: auto; }
  code { font-family: ui-monospace, monospace; }
  blockquote { border-left: 3px solid #ccc; margin-left: 0; padding-left: 1rem; color: #555; }
</style>
</head>
<body>
<h1>${escapeHtml(safeTitle)}</h1>
${body}
</body>
</html>`;
      downloadBlob(
        new Blob([html], { type: "text/html;charset=utf-8" }),
        `${slugifyFilename(safeTitle)}.html`,
      );
      return;
    }
    case "markdown": {
      downloadBlob(
        new Blob([content], { type: "text/markdown;charset=utf-8" }),
        `${slugifyFilename(safeTitle)}.md`,
      );
      return;
    }
    default: {
      const _exhaustive: never = format;
      throw new Error(`Unsupported export format: ${_exhaustive}`);
    }
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
