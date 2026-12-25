"use client";

import { FolderOpen, MoreHorizontal, Pencil, Star, Trash2, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { can } from "@/lib/permissions";
import type { DocumentSummary } from "@/types/document";

export type DocumentAction = "rename" | "share" | "delete";

export function DocumentActions({
  doc,
  onStar,
  onAction,
}: {
  doc: DocumentSummary;
  onStar: (doc: DocumentSummary) => void;
  onAction: (action: DocumentAction, doc: DocumentSummary) => void;
}) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Actions for ${doc.title}`}>
          <MoreHorizontal className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem onSelect={() => router.push(`/documents/${doc.id}`)}><FolderOpen /> Open</DropdownMenuItem>
        {can(doc.role, "rename") && (
          <DropdownMenuItem onSelect={() => onAction("rename", doc)}><Pencil /> Rename</DropdownMenuItem>
        )}
        {can(doc.role, "share") && (
          <DropdownMenuItem onSelect={() => onAction("share", doc)}><UserPlus /> Share</DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => onStar(doc)}><Star /> {doc.isStarred ? "Unstar" : "Star"}</DropdownMenuItem>
        {can(doc.role, "delete") && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => onAction("delete", doc)}><Trash2 /> Delete</DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
