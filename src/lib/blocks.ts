export type FormatAction =
  | "heading1"
  | "heading2"
  | "heading3"
  | "bold"
  | "italic"
  | "inlineCode"
  | "quote"
  | "bulletList"
  | "orderedList"
  | "codeBlock"
  | "divider";

export type BlockKind =
  | "paragraph"
  | "heading1"
  | "heading2"
  | "heading3"
  | "quote"
  | "bulletList"
  | "orderedList"
  | "code"
  | "divider";

export type EditorBlock = {
  id: string;
  content: string;
};

const LIST_ITEM_RE = /^(\s*)([-*+]|(\d+)\.)(\s+)(.*)$/;

let blockIdCounter = 0;

export function createBlockId(): string {
  blockIdCounter += 1;
  return `b-${Date.now().toString(36)}-${blockIdCounter}`;
}

export function toEditorBlocks(markdown: string): EditorBlock[] {
  return splitMarkdownBlocks(markdown).map((content) => ({
    id: createBlockId(),
    content,
  }));
}

export function joinEditorBlocks(blocks: EditorBlock[]): string {
  return joinMarkdownBlocks(blocks.map((block) => block.content));
}

/** Derive visual/editing kind from block markdown (render-time, not effect state). */
export function detectBlockKind(content: string): BlockKind {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const nonEmpty = lines.filter((line) => line.trim().length > 0);
  const first = nonEmpty[0] ?? "";
  const trimmed = first.trimStart();

  if (trimmed.startsWith("```")) return "code";
  if (/^###\s/.test(trimmed)) return "heading3";
  if (/^##\s/.test(trimmed)) return "heading2";
  if (/^#\s/.test(trimmed)) return "heading1";
  if (/^>\s?/.test(trimmed)) return "quote";
  if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(trimmed) && nonEmpty.length === 1) {
    return "divider";
  }

  if (nonEmpty.length > 0) {
    const listLines = nonEmpty.filter((line) => LIST_ITEM_RE.test(line));
    if (listLines.length === nonEmpty.length) {
      return /^\s*\d+\.\s+/.test(nonEmpty[0]) ? "orderedList" : "bulletList";
    }
  }

  return "paragraph";
}

export function blockInputClassName(kind: BlockKind): string {
  return `notion-input notion-input--${kind}`;
}

/**
 * Continue or exit a list when Enter is pressed inside a list item.
 * Returns null when the cursor is not on a list line.
 */
export function continueListOnEnter(
  text: string,
  cursor: number,
): { next: string; selection: number; exitList: boolean } | null {
  const lineStart = text.lastIndexOf("\n", cursor - 1) + 1;
  const lineEndIdx = text.indexOf("\n", cursor);
  const lineEnd = lineEndIdx === -1 ? text.length : lineEndIdx;
  const line = text.slice(lineStart, lineEnd);
  const match = line.match(LIST_ITEM_RE);
  if (!match) return null;

  const indent = match[1];
  const marker = match[2];
  const numbered = match[3];
  const body = match[5] ?? "";

  // Empty item → leave the list (strip the marker line)
  if (body.trim() === "") {
    const before = text.slice(0, lineStart);
    const after = text.slice(lineEnd).replace(/^\n/, "");
    const next = `${before}${after}`;
    return {
      next,
      selection: before.length,
      exitList: true,
    };
  }

  const nextMarker = numbered ? `${Number(numbered) + 1}.` : marker;
  const insert = `\n${indent}${nextMarker} `;
  const next = `${text.slice(0, cursor)}${insert}${text.slice(cursor)}`;
  return {
    next,
    selection: cursor + insert.length,
    exitList: false,
  };
}

/**
 * Split markdown into editable blocks. Fenced code stays as one block;
 * blank lines separate paragraphs; headings start their own block.
 * Consecutive list items stay in one block (including after a single blank line
 * between items, which markdown treats as a loose list).
 */
export function splitMarkdownBlocks(markdown: string): string[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: string[] = [];
  let current: string[] = [];
  let inFence = false;

  const flush = () => {
    if (current.length === 0) return;
    blocks.push(current.join("\n"));
    current = [];
  };

  const isListLine = (line: string) => LIST_ITEM_RE.test(line);
  const isInListBlock = () =>
    current.length > 0 && current.some((line) => isListLine(line));

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmedStart = line.trimStart();

    if (trimmedStart.startsWith("```")) {
      if (!inFence) {
        flush();
        inFence = true;
        current.push(line);
      } else {
        current.push(line);
        flush();
        inFence = false;
      }
      continue;
    }

    if (inFence) {
      current.push(line);
      continue;
    }

    if (line.trim() === "") {
      // Keep loose lists together when the next non-empty line is still a list item
      if (isInListBlock()) {
        let look = i + 1;
        while (look < lines.length && lines[look].trim() === "") look += 1;
        if (look < lines.length && isListLine(lines[look])) {
          current.push(line);
          continue;
        }
      }
      flush();
      continue;
    }

    if (/^#{1,6}\s/.test(line) && current.length > 0) {
      flush();
      current.push(line);
      flush();
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line) && current.length > 0) {
      flush();
      current.push(line);
      flush();
      continue;
    }

    // Don't merge a list into a preceding paragraph
    if (isListLine(line) && current.length > 0 && !isInListBlock()) {
      flush();
    }

    // Don't merge a paragraph into a preceding list
    if (!isListLine(line) && isInListBlock()) {
      flush();
    }

    current.push(line);
  }

  flush();
  return blocks.length > 0 ? blocks : [""];
}

export function joinMarkdownBlocks(blocks: string[]): string {
  return blocks.join("\n\n").replace(/\n{3,}/g, "\n\n");
}

function prefixLines(text: string, prefix: string): string {
  if (!text.trim()) return prefix;
  return text
    .split("\n")
    .map((line) => (line.trim() ? `${prefix}${line}` : line))
    .join("\n");
}

function stripHeading(text: string): string {
  return text.replace(/^#{1,6}\s+/, "");
}

/**
 * Apply a formatting action to selected text (or the whole block when empty).
 */
export function applyFormatToText(
  text: string,
  action: FormatAction,
  selectionStart: number,
  selectionEnd: number,
): { next: string; selectionStart: number; selectionEnd: number } {
  const hasSelection = selectionStart !== selectionEnd;
  const selected = text.slice(selectionStart, selectionEnd);
  const before = text.slice(0, selectionStart);
  const after = text.slice(selectionEnd);

  const wrap = (left: string, right: string, placeholder: string) => {
    const inner = hasSelection ? selected : placeholder;
    const next = `${before}${left}${inner}${right}${after}`;
    const start = before.length + left.length;
    return {
      next,
      selectionStart: start,
      selectionEnd: start + inner.length,
    };
  };

  switch (action) {
    case "bold":
      return wrap("**", "**", "bold text");
    case "italic":
      return wrap("*", "*", "italic text");
    case "inlineCode":
      return wrap("`", "`", "code");
    case "heading1":
    case "heading2":
    case "heading3": {
      const level = action === "heading1" ? 1 : action === "heading2" ? 2 : 3;
      const hashes = "#".repeat(level);
      const body = stripHeading(
        hasSelection ? selected : text.trim() || "Heading",
      );
      if (hasSelection) {
        const next = `${before}${hashes} ${body}${after}`;
        return {
          next,
          selectionStart: before.length,
          selectionEnd: before.length + hashes.length + 1 + body.length,
        };
      }
      return {
        next: `${hashes} ${body}`,
        selectionStart: hashes.length + 1,
        selectionEnd: hashes.length + 1 + body.length,
      };
    }
    case "quote": {
      const target = hasSelection ? selected : text;
      const quoted = prefixLines(target || "Quote", "> ");
      if (hasSelection) {
        const next = `${before}${quoted}${after}`;
        return {
          next,
          selectionStart: before.length,
          selectionEnd: before.length + quoted.length,
        };
      }
      return { next: quoted, selectionStart: 2, selectionEnd: quoted.length };
    }
    case "bulletList": {
      const target = hasSelection ? selected : text;
      const listed = prefixLines(target || "List item", "- ");
      if (hasSelection) {
        const next = `${before}${listed}${after}`;
        return {
          next,
          selectionStart: before.length,
          selectionEnd: before.length + listed.length,
        };
      }
      return { next: listed, selectionStart: 2, selectionEnd: listed.length };
    }
    case "orderedList": {
      const target = hasSelection ? selected : text;
      const listed = prefixLines(target || "List item", "1. ");
      if (hasSelection) {
        const next = `${before}${listed}${after}`;
        return {
          next,
          selectionStart: before.length,
          selectionEnd: before.length + listed.length,
        };
      }
      return { next: listed, selectionStart: 3, selectionEnd: listed.length };
    }
    case "codeBlock": {
      const inner = hasSelection ? selected : "code";
      const fence = `\`\`\`\n${inner}\n\`\`\``;
      if (hasSelection) {
        const next = `${before}${fence}${after}`;
        return {
          next,
          selectionStart: before.length + 4,
          selectionEnd: before.length + 4 + inner.length,
        };
      }
      return {
        next: fence,
        selectionStart: 4,
        selectionEnd: 4 + inner.length,
      };
    }
    case "divider": {
      const next = hasSelection
        ? `${before}\n\n---\n\n${after}`
        : text.trim()
          ? `${text}\n\n---`
          : "---";
      const pos = next.length;
      return { next, selectionStart: pos, selectionEnd: pos };
    }
    default: {
      const _exhaustive: never = action;
      void _exhaustive;
      return { next: text, selectionStart, selectionEnd };
    }
  }
}
