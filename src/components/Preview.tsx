"use client";

import { useDeferredValue } from "react";
import { renderMarkdown } from "@/lib/markdown";

type PreviewProps = {
  content: string;
};

export function Preview({ content }: PreviewProps) {
  const deferred = useDeferredValue(content);
  const html = renderMarkdown(deferred);

  return (
    <section
      className="preview-pane h-full min-h-0 overflow-auto px-4 py-5 md:px-8 md:py-8"
      aria-label="Markdown preview"
    >
      {deferred.trim().length === 0 ? (
        <p className="font-serif text-ink-muted/70 italic">
          Preview appears as you write.
        </p>
      ) : (
        <article
          className="markdown-body font-serif"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: HTML is sanitized with DOMPurify in renderMarkdown
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}
    </section>
  );
}
