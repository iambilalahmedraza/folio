"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { DocumentSummary } from "@/types/document";
import type { User } from "@/types/user";

interface WorkspaceData {
  user: User;
  users: User[];
  documents: DocumentSummary[];
}

/** Loads the current account and everything it can access. */
export function useDocuments() {
  const [data, setData] = useState<WorkspaceData>();
  const [error, setError] = useState("");
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    try {
      const [user, users, documents] = await Promise.all([
        api<User>("/api/session"),
        api<User[]>("/api/users"),
        api<DocumentSummary[]>("/api/documents"),
      ]);
      // A slower, older response must not replace a newer account's documents.
      if (request !== latest.current) return;
      setData({ user, users, documents });
      setError("");
    } catch (e) {
      if (request === latest.current) setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after the requests finish
    void reload();
  }, [reload]);

  const switchUser = useCallback(
    async (userId: string) => {
      await api("/api/session", "POST", { userId });
      setData(undefined); // never show one account's documents to another
      await reload();
    },
    [reload],
  );

  const toggleStar = useCallback(async (doc: DocumentSummary) => {
    const setStarred = (isStarred: boolean) =>
      setData((current) =>
        current && {
          ...current,
          documents: current.documents.map((d) => (d.id === doc.id ? { ...d, isStarred } : d)),
        },
      );
    setStarred(!doc.isStarred);
    try {
      await api(`/api/documents/${doc.id}/star`, doc.isStarred ? "DELETE" : "PUT");
    } catch (e) {
      setStarred(doc.isStarred);
      throw e;
    }
  }, []);

  return { data, error, reload, switchUser, toggleStar };
}
