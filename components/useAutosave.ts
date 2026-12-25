"use client";

import type { JSONContent } from "@tiptap/core";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError, errorMessage } from "@/lib/api";

export type SaveState =
  | { kind: "saved" | "pending" | "saving" }
  | { kind: "error"; message: string }
  | { kind: "conflict"; currentVersion: number };

const DELAY_MS = 800;

/**
 * Debounced autosave. Only one request runs at a time, because each save must
 * be based on the version returned by the previous one.
 */
export function useAutosave(documentId: string, initialVersion: number) {
  const [state, setState] = useState<SaveState>({ kind: "saved" });
  const version = useRef(initialVersion);
  const unsaved = useRef<JSONContent | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const running = useRef<Promise<boolean> | null>(null);
  const conflicted = useRef(false);

  /** Saves everything outstanding. Resolves to false if changes remain unsaved. */
  const flush = useCallback((): Promise<boolean> => {
    clearTimeout(timer.current);
    if (running.current) return running.current;

    const run = async () => {
      while (unsaved.current && !conflicted.current) {
        const content = unsaved.current;
        unsaved.current = null;
        setState({ kind: "saving" });
        try {
          const saved = await api<{ version: number }>(`/api/documents/${documentId}`, "PATCH", {
            content,
            baseVersion: version.current,
          });
          version.current = saved.version;
        } catch (error) {
          unsaved.current ??= content; // keep newer edits if there are any
          if (error instanceof ApiError && error.status === 409) {
            conflicted.current = true;
            setState({ kind: "conflict", currentVersion: Number(error.body.currentVersion) });
          } else {
            setState({ kind: "error", message: errorMessage(error) });
          }
          return false;
        }
      }
      if (conflicted.current) return false;
      setState({ kind: "saved" });
      return true;
    };

    running.current = run().finally(() => {
      running.current = null;
    });
    return running.current;
  }, [documentId]);

  const change = useCallback(
    (content: JSONContent) => {
      unsaved.current = content;
      if (conflicted.current) return; // wait for the user's choice
      setState({ kind: "pending" });
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, DELAY_MS);
    },
    [flush],
  );

  /** Resolves a conflict by saving this browser's copy over the newer one. */
  const overwrite = useCallback(
    (currentVersion: number) => {
      version.current = currentVersion;
      conflicted.current = false;
      return flush();
    },
    [flush],
  );

  /** Drops unsaved edits, so reloading does not trigger the leave warning. */
  const discard = useCallback(() => {
    clearTimeout(timer.current);
    unsaved.current = null;
  }, []);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (unsaved.current || running.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      void flush(); // leaving through in-app navigation
    };
  }, [flush]);

  return { state, change, flush, overwrite, discard };
}
