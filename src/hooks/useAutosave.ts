"use client";

import { useEffect, useRef, useState } from "react";
import type { SaveStatus } from "@/lib/types";

type AutosaveOptions<T> = {
  value: T;
  enabled?: boolean;
  delayMs?: number;
  onSave: (value: T) => void | Promise<void>;
};

/**
 * Debounced autosave. Marks status as saving → saved (or error).
 * Cmd/Ctrl+S can call `flush()` for an immediate write.
 */
export function useAutosave<T>({
  value,
  enabled = true,
  delayMs = 450,
  onSave,
}: AutosaveOptions<T>) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const skipFirst = useRef(true);
  const latestValue = useRef(value);
  const onSaveRef = useRef(onSave);
  latestValue.current = value;
  onSaveRef.current = onSave;

  useEffect(() => {
    if (!enabled) return;
    if (skipFirst.current) {
      skipFirst.current = false;
      return;
    }

    setStatus("saving");
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          await onSaveRef.current(value);
          setStatus("saved");
          setLastSavedAt(Date.now());
        } catch {
          setStatus("error");
        }
      })();
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [value, delayMs, enabled]);

  async function flush() {
    setStatus("saving");
    try {
      await onSaveRef.current(latestValue.current);
      setStatus("saved");
      setLastSavedAt(Date.now());
    } catch {
      setStatus("error");
    }
  }

  return { status, lastSavedAt, flush };
}
