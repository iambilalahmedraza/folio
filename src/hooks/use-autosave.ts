"use client";

import type { JSONContent } from "@tiptap/core";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError, errorMessage } from "@/lib/api";

export type SaveState =
  | { kind: "saved" | "pending" | "saving" }
  | { kind: "failed"; message: string }
  | { kind: "blocked"; message: string } // access lost or document deleted: retrying won't help
  | { kind: "conflict"; currentRevision: number };

interface Changes {
  title?: string;
  content?: JSONContent;
}

const DELAY_MS = 800;

/**
 * Debounced autosave. Only one request runs at a time, because each save must
 * be based on the revision returned by the previous one.
 */
export function useAutosave(documentId: string, initial: { revision: number; updatedAt: string }) {
  const [state, setState] = useState<SaveState>({ kind: "saved" });
  const [savedAt, setSavedAt] = useState(initial.updatedAt);
  const revision = useRef(initial.revision);
  const unsaved = useRef<Changes | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const running = useRef<Promise<boolean> | null>(null);
  const halted = useRef(false); // set by a conflict or lost access, until resolved

  /** Saves everything outstanding. Resolves to false if changes remain unsaved. */
  const flush = useCallback((): Promise<boolean> => {
    clearTimeout(timer.current);
    if (running.current) return running.current;

    const run = async () => {
      while (unsaved.current && !halted.current) {
        const changes: Changes = unsaved.current;
        unsaved.current = null;
        setState({ kind: "saving" });
        try {
          const saved = await api<{ revision: number; updatedAt: string }>(
            `/api/documents/${documentId}`,
            "PATCH",
            changes.content ? { ...changes, revision: revision.current } : changes,
          );
          // A title-only save reports the latest revision, which may include
          // someone else's content. Adopting it would hide that conflict.
          if (changes.content) revision.current = saved.revision;
          setSavedAt(saved.updatedAt);
        } catch (error) {
          // Keep the failed changes, with anything typed since then on top.
          unsaved.current = { ...changes, ...(unsaved.current as Changes | null) };
          const status = error instanceof ApiError ? error.status : 0;
          if (error instanceof ApiError && status === 409 && error.currentRevision) {
            halted.current = true;
            setState({ kind: "conflict", currentRevision: error.currentRevision });
          } else if (status === 403 || status === 404) {
            halted.current = true;
            setState({ kind: "blocked", message: errorMessage(error) });
          } else {
            setState({ kind: "failed", message: errorMessage(error) });
          }
          return false;
        }
      }
      if (unsaved.current) return false;
      setState({ kind: "saved" });
      return true;
    };

    running.current = run().finally(() => {
      running.current = null;
    });
    return running.current;
  }, [documentId]);

  const change = useCallback(
    (changes: Changes) => {
      unsaved.current = { ...unsaved.current, ...changes };
      if (halted.current) return;
      setState({ kind: "pending" });
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, DELAY_MS);
    },
    [flush],
  );

  /** Resolves a conflict by saving this browser's copy over the newer one. */
  const overwrite = useCallback(
    (currentRevision: number) => {
      revision.current = currentRevision;
      halted.current = false;
      return flush();
    },
    [flush],
  );

  /** Drops unsaved edits, so leaving on purpose does not trigger a warning or a save. */
  const discard = useCallback(() => {
    clearTimeout(timer.current);
    unsaved.current = null;
  }, []);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (unsaved.current || running.current) event.preventDefault();
    };
    const saveNow = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void flush();
      }
    };
    window.addEventListener("beforeunload", warn);
    window.addEventListener("keydown", saveNow);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("keydown", saveNow);
      void flush(); // covers the browser's Back button
    };
  }, [flush]);

  return { state, savedAt, change, flush, overwrite, discard };
}
