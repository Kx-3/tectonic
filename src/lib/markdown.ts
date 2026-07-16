import type { Config as DomPurifyConfig } from "dompurify";
import DOMPurify from "dompurify";
import hljs from "highlight.js";
import MarkdownIt from "markdown-it";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Client-side markdown pipeline:
 * markdown-it parses → highlight.js colors fenced code → DOMPurify strips XSS.
 * html:false keeps raw HTML out of the input; sanitization is defense-in-depth.
 */
const markdown = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: true,
  breaks: false,
  highlight(str, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return hljs.highlight(str, { language: lang, ignoreIllegals: true })
          .value;
      } catch {
        // Fall through to auto-detect
      }
    }
    try {
      return hljs.highlightAuto(str).value;
    } catch {
      return escapeHtml(str);
    }
  },
});

const PURIFY_CONFIG: DomPurifyConfig = {
  USE_PROFILES: { html: true },
  ALLOWED_TAGS: [
    "a",
    "blockquote",
    "br",
    "code",
    "em",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "hr",
    "img",
    "li",
    "ol",
    "p",
    "pre",
    "strong",
    "table",
    "tbody",
    "td",
    "th",
    "thead",
    "tr",
    "ul",
    "span",
  ],
  ALLOWED_ATTR: ["href", "title", "target", "rel", "class", "alt", "src"],
  ALLOW_DATA_ATTR: false,
};

export function renderMarkdown(source: string): string {
  const dirty = markdown.render(source || "");
  if (typeof window === "undefined") {
    return dirty;
  }
  return DOMPurify.sanitize(dirty, PURIFY_CONFIG);
}

export function getMarkdownParser(): MarkdownIt {
  return markdown;
}

export function slugifyFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "document";
}
