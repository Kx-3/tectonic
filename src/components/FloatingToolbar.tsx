"use client";

import {
  Bold,
  Code,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Minus,
  Quote,
} from "lucide-react";
import type { FormatAction } from "@/lib/blocks";

type FloatingToolbarProps = {
  onFormat: (action: FormatAction) => void;
};

const ACTIONS: {
  action: FormatAction;
  label: string;
  icon: React.ReactNode;
}[] = [
  {
    action: "heading1",
    label: "Heading 1",
    icon: <Heading1 className="size-4" />,
  },
  {
    action: "heading2",
    label: "Heading 2",
    icon: <Heading2 className="size-4" />,
  },
  {
    action: "heading3",
    label: "Heading 3",
    icon: <Heading3 className="size-4" />,
  },
  { action: "bold", label: "Bold", icon: <Bold className="size-4" /> },
  { action: "italic", label: "Italic", icon: <Italic className="size-4" /> },
  {
    action: "inlineCode",
    label: "Inline code",
    icon: <Code className="size-4" />,
  },
  { action: "quote", label: "Quote", icon: <Quote className="size-4" /> },
  {
    action: "bulletList",
    label: "Bullet list",
    icon: <List className="size-4" />,
  },
  {
    action: "orderedList",
    label: "Numbered list",
    icon: <ListOrdered className="size-4" />,
  },
  {
    action: "codeBlock",
    label: "Code block",
    icon: <Code2 className="size-4" />,
  },
  { action: "divider", label: "Divider", icon: <Minus className="size-4" /> },
];

export function FloatingToolbar({ onFormat }: FloatingToolbarProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-3">
      <div
        className="pointer-events-auto flex max-w-[calc(100vw-1.5rem)] items-center gap-0.5 overflow-x-auto rounded-full border border-edge/80 bg-surface/95 p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.08)] backdrop-blur-md dark:shadow-[0_8px_30px_rgba(0,0,0,0.35)]"
        role="toolbar"
        aria-label="Text formatting"
      >
        {ACTIONS.map((item, index) => (
          <span key={item.action} className="contents">
            {(index === 3 || index === 6 || index === 9) && (
              <span
                className="mx-0.5 hidden h-5 w-px shrink-0 bg-edge sm:block"
                aria-hidden
              />
            )}
            <button
              type="button"
              title={item.label}
              aria-label={item.label}
              onMouseDown={(event) => {
                // Keep editor selection/focus when clicking the toolbar
                event.preventDefault();
              }}
              onClick={() => onFormat(item.action)}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            >
              {item.icon}
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
