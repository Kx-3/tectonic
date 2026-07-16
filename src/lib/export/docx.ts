import {
  AlignmentType,
  Document,
  HeadingLevel,
  type IParagraphOptions,
  Packer,
  Paragraph,
  TextRun,
} from "docx";
import type Token from "markdown-it/lib/token.mjs";
import { getMarkdownParser, slugifyFilename } from "@/lib/markdown";
import type { ExportResult } from "@/lib/types";

type InlineSegment = {
  text: string;
  bold?: boolean;
  italics?: boolean;
  code?: boolean;
};

function collectInline(tokens: Token[] | null | undefined): InlineSegment[] {
  const segments: InlineSegment[] = [];
  if (!tokens) return segments;

  let bold = false;
  let italics = false;
  const code = false;

  for (const token of tokens) {
    switch (token.type) {
      case "strong_open":
        bold = true;
        break;
      case "strong_close":
        bold = false;
        break;
      case "em_open":
        italics = true;
        break;
      case "em_close":
        italics = false;
        break;
      case "code_inline":
        segments.push({ text: token.content, bold, italics, code: true });
        break;
      case "softbreak":
        segments.push({ text: " ", bold, italics, code });
        break;
      case "hardbreak":
        segments.push({ text: "\n", bold, italics, code });
        break;
      case "text":
        if (token.content) {
          segments.push({ text: token.content, bold, italics, code });
        }
        break;
      default:
        if (token.children?.length) {
          segments.push(...collectInline(token.children));
        } else if (token.content) {
          segments.push({ text: token.content, bold, italics, code });
        }
        break;
    }
  }

  return segments;
}

function inlineRuns(tokens: Token[] | null | undefined): TextRun[] {
  return collectInline(tokens).map(
    (segment) =>
      new TextRun({
        text: segment.text,
        bold: segment.bold,
        italics: segment.italics,
        font: segment.code ? "Courier New" : "Calibri",
        size: segment.code ? 20 : 22,
      }),
  );
}

function headingLevel(
  tag: string,
): (typeof HeadingLevel)[keyof typeof HeadingLevel] {
  switch (tag) {
    case "h1":
      return HeadingLevel.HEADING_1;
    case "h2":
      return HeadingLevel.HEADING_2;
    case "h3":
      return HeadingLevel.HEADING_3;
    case "h4":
      return HeadingLevel.HEADING_4;
    case "h5":
      return HeadingLevel.HEADING_5;
    default:
      return HeadingLevel.HEADING_6;
  }
}

function paragraphFromInline(
  inlineToken: Token,
  options: IParagraphOptions = {},
): Paragraph {
  const runs = inlineRuns(inlineToken.children);
  return new Paragraph({
    ...options,
    children: runs.length > 0 ? runs : [new TextRun({ text: "" })],
  });
}

/**
 * Document transformation: markdown tokens → DOCX paragraphs (client-side).
 * Generation stays in-browser via Packer.toBlob — no server round-trip.
 */
export async function exportToDocx(
  markdownSource: string,
  title: string,
): Promise<ExportResult> {
  const parser = getMarkdownParser();
  const tokens = parser.parse(markdownSource || "", {});
  const children: Paragraph[] = [];

  children.push(
    new Paragraph({
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.LEFT,
      spacing: { after: 300 },
      children: [
        new TextRun({
          text: title || "Untitled",
          bold: true,
          size: 36,
          font: "Calibri",
        }),
      ],
    }),
  );

  let i = 0;
  while (i < tokens.length) {
    const token = tokens[i];

    if (token.type === "heading_open") {
      children.push(
        paragraphFromInline(tokens[i + 1], {
          heading: headingLevel(token.tag),
          spacing: { before: 240, after: 120 },
        }),
      );
      i += 3;
      continue;
    }

    if (token.type === "paragraph_open") {
      children.push(
        paragraphFromInline(tokens[i + 1], {
          spacing: { after: 160 },
        }),
      );
      i += 3;
      continue;
    }

    if (token.type === "blockquote_open") {
      i += 1;
      while (i < tokens.length && tokens[i].type !== "blockquote_close") {
        if (tokens[i].type === "paragraph_open") {
          children.push(
            paragraphFromInline(tokens[i + 1], {
              spacing: { after: 120 },
              indent: { left: 420 },
              border: {
                left: {
                  color: "999999",
                  space: 8,
                  style: "single",
                  size: 12,
                },
              },
            }),
          );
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
              const prefix = ordered ? `${index}. ` : "• ";
              children.push(
                new Paragraph({
                  spacing: { after: 80 },
                  indent: { left: 360 },
                  children: [
                    new TextRun({ text: prefix, font: "Calibri", size: 22 }),
                    ...inlineRuns(tokens[i + 1].children),
                  ],
                }),
              );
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
      continue;
    }

    if (token.type === "fence" || token.type === "code_block") {
      const code = token.content.replace(/\n$/, "");
      for (const line of code.split("\n")) {
        children.push(
          new Paragraph({
            spacing: { after: 0 },
            shading: { type: "clear", fill: "F4F4F5" },
            children: [
              new TextRun({
                text: line || " ",
                font: "Courier New",
                size: 18,
              }),
            ],
          }),
        );
      }
      children.push(new Paragraph({ children: [] }));
      i += 1;
      continue;
    }

    if (token.type === "hr") {
      children.push(
        new Paragraph({
          border: {
            bottom: { color: "CCCCCC", space: 1, style: "single", size: 6 },
          },
          spacing: { before: 200, after: 200 },
          children: [],
        }),
      );
      i += 1;
      continue;
    }

    i += 1;
  }

  const doc = new Document({
    creator: "Tectonic",
    title: title || "Untitled",
    description: "Exported from Tectonic markdown editor",
    sections: [
      {
        properties: {},
        children:
          children.length > 0
            ? children
            : [new Paragraph({ children: [new TextRun({ text: "" })] })],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  return {
    blob,
    filename: `${slugifyFilename(title)}.docx`,
  };
}
