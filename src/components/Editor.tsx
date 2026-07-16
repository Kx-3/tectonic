"use client";

type EditorProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function Editor({ value, onChange, disabled }: EditorProps) {
  return (
    <label className="flex h-full min-h-[50vh] flex-col md:min-h-0">
      <span className="sr-only">Markdown editor</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        spellCheck
        placeholder="Start writing markdown…"
        className="editor-surface h-full min-h-0 w-full flex-1 resize-none border-0 bg-transparent px-4 py-5 font-serif text-[1.05rem] leading-7 text-ink outline-none placeholder:text-ink-muted/50 focus-visible:ring-0 md:px-8 md:py-8 md:text-[1.125rem] md:leading-8"
        aria-label="Markdown document editor"
      />
    </label>
  );
}
