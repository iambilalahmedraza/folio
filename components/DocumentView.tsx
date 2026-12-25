"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { DocumentDetail } from "@/lib/types";
import { DocumentEditor } from "./DocumentEditor";

/**
 * Loads the document in the browser rather than through page props, so
 * reopening it never starts from a stale cached version.
 */
export function DocumentView({ id }: { id: string }) {
  const [doc, setDoc] = useState<DocumentDetail>();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api<DocumentDetail>(`/api/documents/${id}`).then(
      (loaded) => active && setDoc(loaded),
      (e) => active && setError(errorMessage(e)),
    );
    return () => {
      active = false;
    };
  }, [id]);

  if (doc) return <DocumentEditor doc={doc} />;
  return (
    <main className="notice">
      {error ? <p className="error" role="alert">{error}</p> : <p className="muted">Loading…</p>}
      {error && <Link href="/">Back to documents</Link>}
    </main>
  );
}
