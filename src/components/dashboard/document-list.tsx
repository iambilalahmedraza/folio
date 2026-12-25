"use client";

import { formatDistanceToNow } from "date-fns";
import { FileText, Star } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/user-avatar";
import { cn } from "@/lib/utils";
import type { DocumentSummary } from "@/types/document";
import { DocumentActions, type DocumentAction } from "./document-actions";

const COLUMNS = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-3 md:grid-cols-[minmax(0,1fr)_9rem_6rem_8rem_4.5rem]";

function accessLabel(doc: DocumentSummary): string {
  if (doc.role === "owner") return doc.isShared ? "Shared" : "";
  return doc.role === "editor" ? "Can edit" : "View only";
}

export function DocumentList({
  documents,
  currentUserId,
  onStar,
  onAction,
}: {
  documents: DocumentSummary[];
  currentUserId: string;
  onStar: (doc: DocumentSummary) => void;
  onAction: (action: DocumentAction, doc: DocumentSummary) => void;
}) {
  return (
    <div>
      <div aria-hidden className={cn(COLUMNS, "hidden h-8 border-b text-xs text-muted-foreground md:grid")}>
        <span>Title</span><span>Owner</span><span>Access</span><span>Last edited</span>
      </div>
      <ul>
        {documents.map((doc) => {
          const access = accessLabel(doc);
          const edited = formatDistanceToNow(new Date(doc.updatedAt), { addSuffix: true });
          return (
            <li key={doc.id} className={cn(COLUMNS, "relative border-b py-2.5 transition-colors hover:bg-sidebar")}>
              <div className="flex min-w-0 items-start gap-3">
                <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0">
                  {/* The link's ::after covers the row, so the whole row opens the document. */}
                  <Link
                    href={`/documents/${doc.id}`}
                    prefetch={false}
                    className="block truncate text-sm font-medium outline-none after:absolute after:inset-0 focus-visible:after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring"
                  >
                    {doc.title}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">{doc.preview || "Empty document"}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground md:hidden">
                    {[doc.role === "owner" ? "You" : doc.owner.name, access, edited].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>
              <div className="hidden min-w-0 items-center gap-2 text-sm md:flex">
                <UserAvatar user={doc.owner} />
                <span className="truncate">{doc.owner.id === currentUserId ? "You" : doc.owner.name}</span>
              </div>
              <div className="hidden md:block">
                {access && (
                  <span
                    className={cn(
                      "rounded-md px-1.5 py-0.5 text-xs whitespace-nowrap",
                      doc.role === "owner" ? "bg-muted text-zinc-600" : "bg-accent text-accent-foreground",
                    )}
                  >
                    {access}
                  </span>
                )}
              </div>
              <time dateTime={doc.updatedAt} title={new Date(doc.updatedAt).toLocaleString()} className="hidden truncate text-xs text-muted-foreground md:block">
                {edited}
              </time>
              <div className="relative z-10 flex justify-end">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Star ${doc.title}`}
                  aria-pressed={doc.isStarred}
                  onClick={() => onStar(doc)}
                >
                  <Star className={doc.isStarred ? "fill-amber-400 text-amber-500" : "text-muted-foreground"} />
                </Button>
                <DocumentActions doc={doc} onStar={onStar} onAction={onAction} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function DocumentListSkeleton() {
  return (
    <div role="status" aria-label="Loading documents">
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="flex items-center gap-3 border-b px-3 py-3.5">
          <Skeleton className="size-4" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="h-3 w-72 max-w-full" />
          </div>
          <Skeleton className="hidden h-3.5 w-24 md:block" />
        </div>
      ))}
    </div>
  );
}
