"use client";

import { CloudOff, Lock } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api, ApiError, errorMessage } from "@/lib/api";
import type { DocumentDetail } from "@/types/document";
import { DocumentEditor } from "./document-editor";

/** Always fetches on open, so the editor never starts from a stale cached revision. */
export function DocumentLoader({ id }: { id: string }) {
  const [doc, setDoc] = useState<DocumentDetail>();
  const [error, setError] = useState<{ status: number; message: string }>();

  const load = useCallback(
    () =>
      api<DocumentDetail>(`/api/documents/${id}`).then(
        (loaded) => {
          setError(undefined);
          setDoc(loaded);
        },
        (e) => setError({ status: e instanceof ApiError ? e.status : 0, message: errorMessage(e) }),
      ),
    [id],
  );

  useEffect(() => {
    void load();
  }, [load]);

  if (doc) return <DocumentEditor doc={doc} />;

  if (error) {
    const denied = error.status === 404 || error.status === 403;
    return (
      <main className="grid min-h-dvh place-items-center">
        <EmptyState
          icon={denied ? Lock : CloudOff}
          title={denied ? "You can't open this document" : "This document couldn't be loaded"}
          description={error.message}
        >
          {!denied && <Button variant="outline" onClick={load}>Try again</Button>}
          <Button asChild><Link href="/dashboard">Back to workspace</Link></Button>
        </EmptyState>
      </main>
    );
  }

  return (
    <main role="status" aria-label="Loading document">
      <div className="h-14 border-b" />
      <div className="mx-auto max-w-[760px] space-y-4 px-6 py-24">
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="mt-8 h-4 w-full" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    </main>
  );
}
