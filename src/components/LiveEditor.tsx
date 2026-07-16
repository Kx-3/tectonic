"use client";

import {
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

function BlockPreview({
  source,
  previewRef,
}: {
  source: string;
  previewRef?: React.Ref<HTMLDivElement>;
}) {
  const deferred = useDeferredValue(source);
  const html = renderMarkdown(deferred || " ");

  return (
    <div
      ref={previewRef}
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
    // Keep caret box in sync when kind (font-size) or content height changes
    el.dataset.blockKind = activeKind;
    el.dataset.blockIndex = String(activeIndex);
    // Reference content length so height recalculates as lines wrap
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

        if (!isActive) {
          return (
            <button
              key={block.id}
              type="button"
              data-block-kind={kind}
              className="notion-block group w-full rounded-sm border border-transparent px-1 py-1 text-left transition-colors hover:bg-surface-hover/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/20"
              onClick={() => focusBlock(index)}
            >
              <BlockPreview source={block.content} />
            </button>
          );
        }

        return (
          <div
            key={block.id}
            data-block-kind={kind}
            className="notion-block notion-block-active rounded-sm px-1 py-1 ring-1 ring-accent/15"
          >
            <label className="sr-only" htmlFor={`block-input-${block.id}`}>
              Edit block {index + 1}
            </label>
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
                syncTextareaHeight(event.currentTarget);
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
              className={activeInputClass}
              aria-label="Markdown block editor"
            />
            {block.content.trim().length > 0 ? (
              <div className="notion-live-mirror" aria-hidden="true">
                <BlockPreview source={block.content} />
              </div>
            ) : null}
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
