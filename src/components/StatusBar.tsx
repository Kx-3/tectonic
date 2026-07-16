"use client";

import { Check, CloudOff, LoaderCircle } from "lucide-react";
import type { SaveStatus } from "@/lib/types";

type StatusBarProps = {
  status: SaveStatus;
  online: boolean;
  wordCount: number;
};

export function StatusBar({ status, online, wordCount }: StatusBarProps) {
  return (
    <footer className="border-t border-edge bg-canvas/80 px-4 py-2 text-xs text-ink-muted backdrop-blur-sm md:px-8">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {!online && (
            <span className="inline-flex items-center gap-1.5">
              <CloudOff className="size-3.5" aria-hidden />
              Offline — edits stay on this device
            </span>
          )}
          {online && <span>Private · local-only</span>}
        </div>
        <div className="flex items-center gap-4">
          <span>
            {wordCount} {wordCount === 1 ? "word" : "words"}
          </span>
          {status === "saving" && (
            <span
              className="inline-flex items-center gap-1.5"
              aria-live="polite"
            >
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
              Saving…
            </span>
          )}
          {status === "saved" && (
            <span
              className="inline-flex items-center gap-1.5"
              aria-live="polite"
            >
              <Check className="size-3.5" aria-hidden />
              Saved locally
            </span>
          )}
          {status === "error" && (
            <span
              className="text-rose-700 dark:text-rose-300"
              aria-live="assertive"
            >
              Couldn’t save — storage may be full
            </span>
          )}
        </div>
      </div>
    </footer>
  );
}
