"use client";

import { CloudOff, FilePlus2, FileUp, Menu, Plus, Search, SearchX, Star, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { Sidebar, type View } from "@/components/layout/sidebar";
import { ShareDialog } from "@/components/sharing/share-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useDocuments } from "@/hooks/use-documents";
import { api, errorMessage } from "@/lib/api";
import { selectDocuments, type Sort } from "@/lib/document-utils";
import type { DocumentSummary } from "@/types/document";
import { DocumentList, DocumentListSkeleton } from "./document-list";
import { ImportDialog } from "./import-dialog";
import { RenameDialog } from "./rename-dialog";

const HEADINGS: Record<View, { title: string; subtitle: string }> = {
  all: { title: "All documents", subtitle: "Everything you own or have been given access to." },
  mine: { title: "My documents", subtitle: "Documents you own." },
  shared: { title: "Shared with me", subtitle: "Documents other people have shared with you." },
  starred: { title: "Starred", subtitle: "Documents you want to find quickly." },
};

type OpenDialog = { kind: "rename" | "share" | "delete"; doc: DocumentSummary } | { kind: "import" } | null;

export function Workspace() {
  const router = useRouter();
  const { data, error, reload, switchUser, toggleStar } = useDocuments();
  const [view, setView] = useState<View>("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("edited");
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const create = () =>
    run(async () => {
      const { id } = await api<{ id: string }>("/api/documents", "POST");
      router.push(`/documents/${id}`);
    });

  const remove = (doc: DocumentSummary) =>
    run(async () => {
      await api(`/api/documents/${doc.id}`, "DELETE");
      toast.success("Document deleted");
      await reload();
    });

  const sidebar = (
    <Sidebar
      data={data}
      view={view}
      busy={busy}
      onCreate={create}
      onViewChange={(next) => {
        setView(next);
        setMenuOpen(false);
      }}
      onSearch={() => {
        setMenuOpen(false);
        // Wait for the mobile menu to release focus.
        setTimeout(() => searchInput.current?.focus(), 50);
      }}
      onSwitchUser={(id) => {
        setMenuOpen(false);
        setSearch("");
        void run(() => switchUser(id));
      }}
    />
  );

  const documents = selectDocuments(data?.documents ?? [], { view, search, sort });

  let content;
  if (error && !data) {
    content = (
      <EmptyState icon={CloudOff} title="Your documents couldn't be loaded" description={error}>
        <Button variant="outline" onClick={reload}>Try again</Button>
      </EmptyState>
    );
  } else if (!data) {
    content = <DocumentListSkeleton />;
  } else if (documents.length) {
    content = (
      <DocumentList
        documents={documents}
        currentUserId={data.user.id}
        onStar={(doc) => toggleStar(doc).catch((e) => toast.error(errorMessage(e)))}
        onAction={(kind, doc) => setDialog({ kind, doc })}
      />
    );
  } else if (search.trim()) {
    content = (
      <EmptyState icon={SearchX} title="No matching documents" description={`No title contains "${search.trim()}".`}>
        <Button variant="outline" onClick={() => setSearch("")}>Clear search</Button>
      </EmptyState>
    );
  } else if (view === "shared") {
    content = <EmptyState icon={Users} title="Nothing shared with you" description="Documents appear here when someone gives you access." />;
  } else if (view === "starred") {
    content = <EmptyState icon={Star} title="No starred documents" description="Use the star next to a document to keep it here." />;
  } else {
    content = (
      <EmptyState icon={FilePlus2} title="No documents yet" description="Start with a blank page, or import a file you already have.">
        <Button onClick={create} disabled={busy}>New document</Button>
        <Button variant="outline" onClick={() => setDialog({ kind: "import" })}>Import file</Button>
      </EmptyState>
    );
  }

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r md:block">{sidebar}</aside>
      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-64 gap-0 p-0" aria-describedby={undefined}>
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Document views and account switcher</SheetDescription>
          {sidebar}
        </SheetContent>
      </Sheet>

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-8">
          <div className="flex flex-wrap items-start gap-3">
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
              <Menu />
            </Button>
            <div className="min-w-48 flex-1">
              <h1 className="text-xl font-semibold tracking-tight">{HEADINGS[view].title}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{HEADINGS[view].subtitle}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setDialog({ kind: "import" })} disabled={!data}>
                <FileUp aria-hidden /> Import file
              </Button>
              <Button className="hover:bg-[#4338ca]" onClick={create} disabled={busy || !data}>
                <Plus aria-hidden /> New document
              </Button>
            </div>
          </div>

          <div className="mt-6 mb-3 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                ref={searchInput}
                type="search"
                aria-label="Search documents by title"
                placeholder="Search by title"
                className="pl-8"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <Select value={sort} onValueChange={(value) => setSort(value as Sort)}>
              <SelectTrigger aria-label="Sort documents" className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="edited">Last edited</SelectItem>
                <SelectItem value="created">Recently created</SelectItem>
                <SelectItem value="title">Alphabetical</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {content}
        </div>
      </main>

      {dialog?.kind === "import" && <ImportDialog onClose={() => setDialog(null)} />}
      {dialog?.kind === "rename" && (
        <RenameDialog doc={dialog.doc} onClose={() => setDialog(null)} onRenamed={reload} />
      )}
      {dialog?.kind === "share" && (
        <ShareDialog document={dialog.doc} onClose={() => setDialog(null)} onChange={() => void reload()} />
      )}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title={`Delete "${dialog.doc.title}"?`}
          description="It will be removed for everyone with access. This can't be undone."
          action="Delete"
          onConfirm={() => remove(dialog.doc)}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
