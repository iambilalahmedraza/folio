"use client";

import { ArrowLeft, MoreHorizontal, Printer, Star, Trash2, UserPlus } from "lucide-react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/user-avatar";
import { can } from "@/lib/permissions";
import type { Collaborator, DocumentDetail } from "@/types/document";

export function EditorHeader({
  doc,
  collaborators,
  starred,
  titleProps,
  status,
  onBack,
  onStar,
  onShare,
  onDelete,
}: {
  doc: DocumentDetail;
  collaborators: Collaborator[];
  starred: boolean;
  titleProps: InputHTMLAttributes<HTMLInputElement>;
  status: ReactNode;
  onBack: () => void;
  onStar: () => void;
  onShare: () => void;
  onDelete: () => void;
}) {
  const people = [doc.owner, ...collaborators];
  return (
    <header className="no-print flex min-h-14 flex-wrap items-center gap-2 border-b px-3 py-2">
      <Button variant="ghost" size="icon" aria-label="Back to workspace" onClick={onBack}><ArrowLeft /></Button>
      <input
        {...titleProps}
        aria-label="Document title in header"
        className="h-8 min-w-24 flex-1 truncate rounded-lg px-2 text-sm font-medium outline-none hover:not-read-only:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
      />
      {status}
      <Button variant="ghost" size="icon" aria-label="Star document" aria-pressed={starred} onClick={onStar}>
        <Star className={starred ? "fill-amber-400 text-amber-500" : "text-muted-foreground"} />
      </Button>
      <div role="img" aria-label={`People with access: ${people.map((p) => p.name).join(", ")}`} className="hidden -space-x-1.5 sm:flex">
        {people.map((person) => <UserAvatar key={person.id} user={person} className="size-7 ring-2 ring-white" />)}
      </div>
      {can(doc.role, "share") && (
        <Button className="hover:bg-[#4338ca]" onClick={onShare}><UserPlus aria-hidden /> Share</Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="More actions"><MoreHorizontal /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {/* Let the menu close first, or it appears in the printout. */}
          <DropdownMenuItem onSelect={() => setTimeout(() => window.print(), 200)}><Printer /> Print or save as PDF</DropdownMenuItem>
          {can(doc.role, "delete") && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={onDelete}><Trash2 /> Delete</DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
