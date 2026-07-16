import { jsPDF } from "jspdf";
import type Token from "markdown-it/lib/token.mjs";
import { getMarkdownParser, slugifyFilename } from "@/lib/markdown";
import type { ExportResult } from "@/lib/types";

/**
 * Client-side PDF export via jsPDF.
 * pdfkit remains in package.json for Node/server tooling parity with the
 * reference stack, but is not used in the browser (it requires Node streams).
 * All PDF generation here stays local — document text never leaves the device.
 */

const PAGE = {
  marginX: 54,
  marginY: 56,
  width: 612,
  height: 792,
};

type TextStyle = {
  font: "times" | "courier";
  style: "normal" | "bold" | "italic" | "bolditalic";
  size: number;
};

function contentWidth(): number {
  return PAGE.width - PAGE.marginX * 2;
}

function ensureSpace(doc: jsPDF, y: number, needed: number): number {
  if (y + needed > PAGE.height - PAGE.marginY) {
    doc.addPage();
    return PAGE.marginY;
  }
  return y;
}

function setStyle(doc: jsPDF, style: TextStyle): void {
  doc.setFont(style.font, style.style);
  doc.setFontSize(style.size);
}

function wrapLines(doc: jsPDF, text: string, maxWidth: number): string[] {
  return doc.splitTextToSize(text || " ", maxWidth) as string[];
}

function drawWrapped(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  style: TextStyle,
  maxWidth = contentWidth(),
  lineGap = 1.35,
): number {
  setStyle(doc, style);
  const lines = wrapLines(doc, text, maxWidth);
  const lineHeight = style.size * lineGap;
  let cursor = y;
  for (const line of lines) {
    cursor = ensureSpace(doc, cursor, lineHeight);
    doc.text(line, x, cursor);
    cursor += lineHeight;
  }
  return cursor;
}

function inlinePlain(tokens: Token[] | null | undefined): string {
  if (!tokens) return "";
  let out = "";
  for (const token of tokens) {
    if (token.type === "text" || token.type === "code_inline") {
      out += token.content;
    } else if (token.type === "softbreak") {
      out += " ";
    } else if (token.type === "hardbreak") {
      out += "\n";
    } else if (token.children?.length) {
      out += inlinePlain(token.children);
    } else if (token.content) {
      out += token.content;
    }
  }
  return out;
}

function headingSize(tag: string): number {
  switch (tag) {
    case "h1":
      return 22;
    case "h2":
      return 18;
    case "h3":
      return 15;
    case "h4":
      return 13;
    default:
      return 12;
  }
}

/**
 * Parsing layer → document layout → file generation (Blob).
 */
export async function exportToPdf(
  markdownSource: string,
  title: string,
): Promise<ExportResult> {
  const doc = new jsPDF({
    unit: "pt",
    format: "letter",
    compress: true,
  });

  doc.setProperties({
    title: title || "Untitled",
    creator: "Tectonic",
  });

  let y = PAGE.marginY;

  y = drawWrapped(doc, title || "Untitled", PAGE.marginX, y, {
    font: "times",
    style: "bold",
    size: 24,
  });
  y += 10;

  const parser = getMarkdownParser();
  const tokens = parser.parse(markdownSource || "", {});

  let i = 0;
  while (i < tokens.length) {
    const token = tokens[i];

    if (token.type === "heading_open") {
      const text = inlinePlain(tokens[i + 1].children);
      y += 8;
      y = drawWrapped(doc, text, PAGE.marginX, y, {
        font: "times",
        style: "bold",
        size: headingSize(token.tag),
      });
      y += 6;
      i += 3;
      continue;
    }

    if (token.type === "paragraph_open") {
      const text = inlinePlain(tokens[i + 1].children);
      y = drawWrapped(doc, text, PAGE.marginX, y, {
        font: "times",
        style: "normal",
        size: 11,
      });
      y += 10;
      i += 3;
      continue;
    }

    if (token.type === "blockquote_open") {
      i += 1;
      while (i < tokens.length && tokens[i].type !== "blockquote_close") {
        if (tokens[i].type === "paragraph_open") {
          const text = inlinePlain(tokens[i + 1].children);
          const quoteX = PAGE.marginX + 14;
          y = ensureSpace(doc, y, 16);
          doc.setDrawColor(160);
          doc.setLineWidth(1.5);
          const startY = y - 8;
          y = drawWrapped(
            doc,
            text,
            quoteX,
            y,
            { font: "times", style: "italic", size: 11 },
            contentWidth() - 14,
          );
          doc.line(PAGE.marginX + 4, startY, PAGE.marginX + 4, y - 4);
          y += 8;
          i += 3;
          continue;
        }
        i += 1;
      }
      i += 1;
      continue;
    }

    if (
      token.type === "bullet_list_open" ||
      token.type === "ordered_list_open"
    ) {
      const ordered = token.type === "ordered_list_open";
      let index = 1;
      i += 1;
      while (
        i < tokens.length &&
        tokens[i].type !== "bullet_list_close" &&
        tokens[i].type !== "ordered_list_close"
      ) {
        if (tokens[i].type === "list_item_open") {
          i += 1;
          while (i < tokens.length && tokens[i].type !== "list_item_close") {
            if (tokens[i].type === "paragraph_open") {
              const text = inlinePlain(tokens[i + 1].children);
              const prefix = ordered ? `${index}. ` : "• ";
              y = drawWrapped(
                doc,
                `${prefix}${text}`,
                PAGE.marginX + 12,
                y,
                { font: "times", style: "normal", size: 11 },
                contentWidth() - 12,
              );
              y += 4;
              index += 1;
              i += 3;
              continue;
            }
            i += 1;
          }
          i += 1;
          continue;
        }
        i += 1;
      }
      i += 1;
      y += 6;
      continue;
    }

    if (token.type === "fence" || token.type === "code_block") {
      const code = token.content.replace(/\n$/, "");
      const lines = code.split("\n");
      const lineHeight = 11;
      const blockHeight = lines.length * lineHeight + 16;
      y = ensureSpace(doc, y, Math.min(blockHeight, 120));
      const blockTop = y - 8;
      doc.setFillColor(245, 245, 244);
      const maxBlock = Math.min(
        blockHeight,
        PAGE.height - PAGE.marginY - blockTop,
      );
      doc.rect(PAGE.marginX, blockTop, contentWidth(), maxBlock, "F");
      for (const line of lines) {
        y = ensureSpace(doc, y, lineHeight + 2);
        if (y === PAGE.marginY) {
          doc.setFillColor(245, 245, 244);
          doc.rect(PAGE.marginX, y - 8, contentWidth(), 40, "F");
        }
        y = drawWrapped(
          doc,
          line || " ",
          PAGE.marginX + 8,
          y,
          { font: "courier", style: "normal", size: 9 },
          contentWidth() - 16,
          1.25,
        );
      }
      y += 12;
      i += 1;
      continue;
    }

    if (token.type === "hr") {
      y = ensureSpace(doc, y, 20);
      doc.setDrawColor(200);
      doc.setLineWidth(0.6);
      doc.line(PAGE.marginX, y, PAGE.width - PAGE.marginX, y);
      y += 16;
      i += 1;
      continue;
    }

    i += 1;
  }

  const blob = doc.output("blob");
  return {
    blob,
    filename: `${slugifyFilename(title)}.pdf`,
  };
}
