"use client";

import { FileText, Files, Plus, Search, Star, User as UserIcon, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { DocumentSummary } from "@/types/document";
import type { User } from "@/types/user";
import { AccountSwitcher } from "./account-switcher";

export type View = "all" | "mine" | "shared" | "starred";

const VIEWS: { id: View; label: string; icon: LucideIcon }[] = [
  { id: "all", label: "All documents", icon: Files },
  { id: "mine", label: "My documents", icon: UserIcon },
  { id: "shared", label: "Shared with me", icon: Users },
  { id: "starred", label: "Starred", icon: Star },
];

const itemClass =
  "flex h-8 w-full items-center gap-2 rounded-lg px-2 text-sm text-zinc-600 transition-colors outline-none hover:bg-black/5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50";

export interface SidebarProps {
  data?: { user: User; users: User[]; documents: DocumentSummary[] };
  view: View;
  busy: boolean;
  onViewChange: (view: View) => void;
  onSearch: () => void;
  onCreate: () => void;
  onSwitchUser: (userId: string) => void;
}

export function Sidebar({ data, view, busy, onViewChange, onSearch, onCreate, onSwitchUser }: SidebarProps) {
  const recent = data?.documents.slice(0, 5) ?? []; // already ordered by last edit

  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div className="flex h-14 items-center gap-2 px-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- a tiny static SVG */}
        <img src="/icon.svg" alt="" className="size-6" />
        <span className="font-semibold tracking-tight">Folio</span>
      </div>
      <div className="space-y-2 px-3">
        <Button className="w-full justify-start hover:bg-[#4338ca]" onClick={onCreate} disabled={busy}>
          <Plus aria-hidden /> New document
        </Button>
        <button type="button" className={itemClass} onClick={onSearch}>
          <Search className="size-4" aria-hidden /> Search documents
        </button>
      </div>
      <nav aria-label="Document views" className="mt-4 space-y-0.5 px-3">
        {VIEWS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={view === id ? "page" : undefined}
            onClick={() => onViewChange(id)}
            className={cn(itemClass, view === id && "bg-accent font-medium text-accent-foreground hover:bg-accent hover:text-accent-foreground")}
          >
            <Icon className="size-4" aria-hidden /> {label}
          </button>
        ))}
      </nav>
      <nav aria-label="Recent documents" className="mt-6 min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        <h2 className="px-2 pb-1 text-xs font-medium text-muted-foreground">Recent</h2>
        {recent.map((doc) => (
          <Link key={doc.id} href={`/documents/${doc.id}`} prefetch={false} className={itemClass}>
            <FileText className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{doc.title}</span>
          </Link>
        ))}
        {data && !recent.length && <p className="px-2 text-xs text-muted-foreground">Nothing yet</p>}
      </nav>
      <div className="border-t p-2">
        {data ? (
          <AccountSwitcher user={data.user} users={data.users} onSwitch={onSwitchUser} />
        ) : (
          <Skeleton className="h-12 w-full" />
        )}
      </div>
    </div>
  );
}
