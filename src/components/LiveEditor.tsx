"use client";

import { GripVertical } from "lucide-react";
import {
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  useDeferredValue,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  applyFormatToText,
  blockInputClassName,
  continueListOnEnter,
  createBlockId,
  detectBlockKind,
  type EditorBlock,
  type FormatAction,
  joinEditorBlocks,
  toEditorBlocks,
} from "@/lib/blocks";
import { renderMarkdown } from "@/lib/markdown";

type LiveEditorProps = {
  value: string;
  onChange: (value: string) => void;
  onFormatReady?: (api: LiveEditorApi) => void;
};

export type LiveEditorApi = {
  applyFormat: (action: FormatAction) => void;
  focus: () => void;
};

function BlockPreview({ source }: { source: string }) {
  const deferred = useDeferredValue(source);
  const html = renderMarkdown(deferred || " ");

  return (
    <div
      className="markdown-body notion-block-preview"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: sanitized in renderMarkdown
      dangerouslySetInnerHTML={{
        __html: deferred.trim()
          ? html
          : '<p class="notion-placeholder">Type something…</p>',
      }}
    />
  );
}

function syncTextareaHeight(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "0px";
  el.style.height = `${Math.max(el.scrollHeight, 40)}px`;
}

function reorderBlocks(
  blocks: EditorBlock[],
  fromIndex: number,
  toIndex: number,
): EditorBlock[] {
  if (fromIndex === toIndex) return blocks;
  const next = [...blocks];
  const [moved] = next.splice(fromIndex, 1);
  let insertAt = toIndex;
  if (fromIndex < toIndex) insertAt -= 1;
  next.splice(insertAt, 0, moved);
  return next;
}

function remapActiveIndex(
  activeIndex: number,
  fromIndex: number,
  toIndex: number,
): number {
  if (activeIndex === fromIndex) {
    return fromIndex < toIndex ? toIndex - 1 : toIndex;
  }
  if (fromIndex < activeIndex && toIndex > activeIndex) return activeIndex - 1;
  if (fromIndex > activeIndex && toIndex <= activeIndex) return activeIndex + 1;
  return activeIndex;
}

export function LiveEditor({
  value,
  onChange,
  onFormatReady,
}: LiveEditorProps) {
  const [blocks, setBlocks] = useState<EditorBlock[]>(() =>
    toEditorBlocks(value),
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [dragFromIndex, setDragFromIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const blocksRef = useRef(blocks);
  const activeIndexRef = useRef(activeIndex);
  const selectionRef = useRef(selection);
  const onChangeRef = useRef(onChange);
  const onFormatReadyRef = useRef(onFormatReady);

  blocksRef.current = blocks;
  activeIndexRef.current = activeIndex;
  selectionRef.current = selection;
  onChangeRef.current = onChange;
  onFormatReadyRef.current = onFormatReady;

  const activeBlock = blocks[activeIndex];
  const activeContent = activeBlock?.content ?? "";
  const activeKind = detectBlockKind(activeContent);
  const activeInputClass = blockInputClassName(activeKind);

  function commit(
    nextBlocks: EditorBlock[],
    nextActive = activeIndexRef.current,
  ) {
    setBlocks(nextBlocks);
    setActiveIndex(nextActive);
    onChangeRef.current(joinEditorBlocks(nextBlocks));
  }

  function updateActiveBlock(nextText: string) {
    const index = activeIndexRef.current;
    const nextBlocks = blocksRef.current.map((block, i) =>
      i === index ? { ...block, content: nextText } : block,
    );
    commit(nextBlocks, index);
  }

  function applyFormat(action: FormatAction) {
    const index = activeIndexRef.current;
    const current = blocksRef.current[index]?.content ?? "";
    const { start, end } = selectionRef.current;
    const result = applyFormatToText(current, action, start, end);
    const nextBlocks = blocksRef.current.map((block, i) =>
      i === index ? { ...block, content: result.next } : block,
    );
    commit(nextBlocks, index);
    setSelection({
      start: result.selectionStart,
      end: result.selectionEnd,
    });
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(result.selectionStart, result.selectionEnd);
      syncTextareaHeight(el);
    });
  }

  useEffect(() => {
    onFormatReadyRef.current?.({
      applyFormat,
      focus: () => textareaRef.current?.focus(),
    });
  });

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.dataset.blockKind = activeKind;
    el.dataset.blockIndex = String(activeIndex);
    void activeContent.length;
    syncTextareaHeight(el);
  }, [activeContent, activeKind, activeIndex]);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  function focusBlock(index: number) {
    setActiveIndex(index);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
      setSelection({ start: len, end: len });
      syncTextareaHeight(el);
    });
  }

  function handleDragStart(index: number, event: ReactDragEvent) {
    setDragFromIndex(index);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(index));
  }

  function handleDragOver(index: number, event: ReactDragEvent) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (dragFromIndex !== null && dragFromIndex !== index) {
      setDropTargetIndex(index);
    }
  }

  function handleDrop(index: number, event: ReactDragEvent) {
    event.preventDefault();
    if (dragFromIndex === null || dragFromIndex === index) {
      setDragFromIndex(null);
      setDropTargetIndex(null);
      return;
    }
    const nextBlocks = reorderBlocks(blocksRef.current, dragFromIndex, index);
    const nextActive = remapActiveIndex(
      activeIndexRef.current,
      dragFromIndex,
      index,
    );
    commit(nextBlocks, nextActive);
    setDragFromIndex(null);
    setDropTargetIndex(null);
  }

  function handleDragEnd() {
    setDragFromIndex(null);
    setDropTargetIndex(null);
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    const el = event.currentTarget;
    const { value: text, selectionStart, selectionEnd } = el;

    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      selectionStart === selectionEnd
    ) {
      const listResult = continueListOnEnter(text, selectionStart);
      if (listResult) {
        event.preventDefault();
        if (listResult.exitList) {
          const index = activeIndexRef.current;
          const before = listResult.next;
          const nextBlocks = [...blocksRef.current];
          nextBlocks[index] = { ...nextBlocks[index], content: before };
          nextBlocks.splice(index + 1, 0, {
            id: createBlockId(),
            content: "",
          });
          commit(nextBlocks, index + 1);
          setSelection({ start: 0, end: 0 });
          return;
        }
        updateActiveBlock(listResult.next);
        setSelection({
          start: listResult.selection,
          end: listResult.selection,
        });
        requestAnimationFrame(() => {
          const input = textareaRef.current;
          if (!input) return;
          input.setSelectionRange(listResult.selection, listResult.selection);
          syncTextareaHeight(input);
        });
        return;
      }

      const atEnd = selectionStart === text.length;
      const trailingEmpty = text.slice(selectionStart).trim() === "";
      if (atEnd || trailingEmpty) {
        event.preventDefault();
        const before = text.slice(0, selectionStart).replace(/\n+$/, "");
        const after = text.slice(selectionEnd).replace(/^\n+/, "");
        const index = activeIndexRef.current;
        const nextBlocks = [...blocksRef.current];
        nextBlocks[index] = { ...nextBlocks[index], content: before };
        nextBlocks.splice(index + 1, 0, {
          id: createBlockId(),
          content: after,
        });
        commit(nextBlocks, index + 1);
        setSelection({ start: 0, end: 0 });
        return;
      }
      if (selectionStart === 0 && text.length > 0) {
        event.preventDefault();
        const index = activeIndexRef.current;
        const nextBlocks = [...blocksRef.current];
        nextBlocks.splice(index, 0, { id: createBlockId(), content: "" });
        commit(nextBlocks, index);
        setSelection({ start: 0, end: 0 });
        return;
      }
    }

    if (
      event.key === "Backspace" &&
      selectionStart === 0 &&
      selectionEnd === 0 &&
      activeIndexRef.current > 0
    ) {
      event.preventDefault();
      const index = activeIndexRef.current;
      const prev = blocksRef.current[index - 1];
      if (text === "") {
        const nextBlocks = blocksRef.current.filter((_, i) => i !== index);
        commit(nextBlocks, index - 1);
        const caret = prev.content.length;
        setSelection({ start: caret, end: caret });
        return;
      }
      const merged = prev.content ? `${prev.content}\n${text}` : text;
      const nextBlocks = blocksRef.current.filter((_, i) => i !== index);
      nextBlocks[index - 1] = { ...nextBlocks[index - 1], content: merged };
      const caret = prev.content.length + (prev.content ? 1 : 0);
      commit(nextBlocks, index - 1);
      setSelection({ start: caret, end: caret });
      return;
    }

    if (event.key === "ArrowUp" && selectionStart === 0 && activeIndex > 0) {
      event.preventDefault();
      focusBlock(activeIndex - 1);
    }

    if (
      event.key === "ArrowDown" &&
      selectionStart === text.length &&
      activeIndex < blocks.length - 1
    ) {
      event.preventDefault();
      focusBlock(activeIndex + 1);
    }
  }

  return (
    <div className="notion-editor mx-auto w-full max-w-[720px] px-4 pb-36 pt-4 sm:px-8 sm:pt-8">
      {blocks.map((block, index) => {
        const isActive = index === activeIndex;
        const kind = isActive ? activeKind : detectBlockKind(block.content);
        const isDragging = dragFromIndex === index;
        const isDropTarget = dropTargetIndex === index;

        return (
          <div
            key={block.id}
            className={`notion-block-row group -ml-7 flex items-start gap-0.5 pl-7 sm:-ml-8 sm:pl-8 ${
              isDragging ? "opacity-40" : ""
            } ${isDropTarget ? "notion-block-row--drop-target" : ""}`}
            onDragOver={(event) => handleDragOver(index, event)}
            onDrop={(event) => handleDrop(index, event)}
          >
            <button
              type="button"
              draggable
              onDragStart={(event) => handleDragStart(index, event)}
              onDragEnd={handleDragEnd}
              className="notion-drag-handle mt-1.5 inline-flex size-6 shrink-0 cursor-grab items-center justify-center rounded text-ink-muted/50 opacity-0 transition-opacity hover:bg-surface-hover hover:text-ink-muted active:cursor-grabbing group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30"
              aria-label={`Drag block ${index + 1}`}
              onMouseDown={(event) => event.stopPropagation()}
            >
              <GripVertical className="size-3.5" aria-hidden />
            </button>

            <div className="min-w-0 flex-1">
              {!isActive ? (
                <button
                  type="button"
                  data-block-kind={kind}
                  className="notion-block w-full rounded-sm border border-transparent px-1 py-1 text-left transition-colors hover:bg-surface-hover/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/20"
                  onClick={() => focusBlock(index)}
                >
                  <BlockPreview source={block.content} />
                </button>
              ) : (
                <div
                  data-block-kind={kind}
                  className="notion-block notion-block-active rounded-sm px-1 py-1 ring-1 ring-accent/15"
                >
                  <label className="sr-only" htmlFor={`block-input-${block.id}`}>
                    Edit block {index + 1}
                  </label>
                  <div className="notion-block-editor grid [&>*]:col-start-1 [&>*]:row-start-1">
                    <div
                      className="notion-block-render pointer-events-none select-none"
                      aria-hidden="true"
                    >
                      <BlockPreview source={block.content} />
                    </div>
                    <textarea
                      id={`block-input-${block.id}`}
                      ref={textareaRef}
                      value={block.content}
                      rows={1}
                      spellCheck
                      onChange={(event) => {
                        updateActiveBlock(event.target.value);
                        setSelection({
                          start: event.target.selectionStart,
                          end: event.target.selectionEnd,
                        });
                      }}
                      onSelect={(event) => {
                        const target = event.currentTarget;
                        setSelection({
                          start: target.selectionStart,
                          end: target.selectionEnd,
                        });
                      }}
                      onKeyDown={onKeyDown}
                      placeholder="Type something…"
                      className={`${activeInputClass} notion-input-overlay`}
                      aria-label="Markdown block editor"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}

      <button
        type="button"
        className="mt-1 w-full rounded-sm px-1 py-8 text-left text-sm text-ink-muted/40 transition-colors hover:bg-surface-hover/40 hover:text-ink-muted"
        onClick={() => {
          const nextBlocks = [
            ...blocksRef.current,
            { id: createBlockId(), content: "" },
          ];
          commit(nextBlocks, nextBlocks.length - 1);
          setSelection({ start: 0, end: 0 });
          requestAnimationFrame(() => {
            const el = textareaRef.current;
            el?.focus();
            syncTextareaHeight(el);
          });
        }}
      >
        Click to continue…
      </button>
    </div>
  );
}
