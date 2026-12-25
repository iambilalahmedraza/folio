"use client";

import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ShareDialog } from "@/components/sharing/share-dialog";
import { Button } from "@/components/ui/button";
import { useAutosave } from "@/hooks/use-autosave";
import { api, errorMessage } from "@/lib/api";
import { extensions } from "@/lib/content";
import { countWords } from "@/lib/document-utils";
import { can } from "@/lib/permissions";
import { MAX_TITLE_LENGTH } from "@/lib/validations";
import type { DocumentDetail } from "@/types/document";
import { EditorHeader } from "./editor-header";
import { EditorToolbar } from "./editor-toolbar";
import { SaveStatus } from "./save-status";

const editorExtensions = [...extensions, Placeholder.configure({ placeholder: "Start writing…" })];

export function DocumentEditor({ doc }: { doc: DocumentDetail }) {
  const router = useRouter();
  const canEdit = can(doc.role, "edit");
  const canRename = can(doc.role, "rename");
  const [title, setTitle] = useState(doc.title);
  const titleBeforeEdit = useRef(doc.title);
  const [starred, setStarred] = useState(doc.isStarred);
  const [collaborators, setCollaborators] = useState(doc.collaborators);
  const [dialog, setDialog] = useState<"share" | "delete" | "leave" | null>(null);
  const { state, savedAt, change, flush, overwrite, discard } = useAutosave(doc.id, doc);

  const editor = useEditor({
    extensions: editorExtensions,
    content: doc.content,
    editable: canEdit,
    immediatelyRender: false,
    editorProps: {
      attributes: { class: "document-content", role: "textbox", "aria-multiline": "true", "aria-label": "Document content" },
    },
    onUpdate: ({ editor }) => change({ content: editor.getJSON() }),
  });

  const titleProps = {
    value: title,
    readOnly: !canRename,
    maxLength: MAX_TITLE_LENGTH,
    onFocus: () => {
      titleBeforeEdit.current = title;
    },
    onChange: (event: { target: { value: string } }) => {
      const next = event.target.value.replace(/\n/g, " ");
      setTitle(next);
      if (next.trim()) change({ title: next.trim() });
    },
    onBlur: () => {
      if (title.trim()) return;
      // An empty title is not allowed, so put the previous one back.
      setTitle(titleBeforeEdit.current);
      change({ title: titleBeforeEdit.current });
      toast.error("A document needs a title.");
    },
  };

  async function goBack() {
    if (await flush()) router.push("/dashboard");
    else setDialog("leave");
  }

  async function toggleStar() {
    setStarred(!starred);
    try {
      await api(`/api/documents/${doc.id}/star`, starred ? "DELETE" : "PUT");
    } catch (e) {
      setStarred(starred);
      toast.error(errorMessage(e));
    }
  }

  async function remove() {
    try {
      await api(`/api/documents/${doc.id}`, "DELETE");
      discard();
      toast.success("Document deleted");
      router.push("/dashboard");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <EditorHeader
        doc={doc}
        collaborators={collaborators}
        starred={starred}
        titleProps={titleProps}
        status={<SaveStatus state={state} readOnly={!canEdit} onRetry={flush} />}
        onBack={goBack}
        onStar={toggleStar}
        onShare={() => setDialog("share")}
        onDelete={() => setDialog("delete")}
      />

      {state.kind === "conflict" && (
        <Banner message="Someone else saved a newer version, so your latest changes aren't saved.">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              discard();
              window.location.reload();
            }}
          >
            Load their version
          </Button>
          <Button size="sm" variant="outline" onClick={() => overwrite(state.currentRevision)}>Replace with mine</Button>
        </Banner>
      )}
      {state.kind === "blocked" && (
        <Banner message={`${state.message} Your latest changes aren't saved. Copy anything you need before you leave.`} />
      )}

      {editor && canEdit && <EditorToolbar editor={editor} />}

      <main className="mx-auto w-full max-w-[808px] flex-1 px-6 py-10 md:py-16">
        <textarea
          {...titleProps}
          rows={1}
          aria-label="Document title"
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              editor?.commands.focus("start");
            }
          }}
          className="mb-6 field-sizing-content w-full resize-none bg-transparent text-3xl leading-tight font-semibold tracking-tight outline-none"
        />
        <EditorContent editor={editor} />
      </main>

      {editor && <StatusBar editor={editor} savedAt={savedAt} />}

      {dialog === "share" && (
        <ShareDialog document={{ ...doc, title }} onClose={() => setDialog(null)} onChange={setCollaborators} />
      )}
      {dialog === "delete" && (
        <ConfirmDialog
          title={`Delete "${title}"?`}
          description="It will be removed for everyone with access. This can't be undone."
          action="Delete"
          onConfirm={remove}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "leave" && (
        <ConfirmDialog
          title="Leave without saving?"
          description="Your latest changes couldn't be saved and will be lost."
          action="Leave"
          onConfirm={() => {
            discard();
            router.push("/dashboard");
          }}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}

function Banner({ message, children }: { message: string; children?: React.ReactNode }) {
  return (
    <div role="alert" className="no-print flex flex-wrap items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm">
      <span>{message}</span>
      {children}
    </div>
  );
}

function StatusBar({ editor, savedAt }: { editor: Editor; savedAt: string }) {
  const { words, characters } = useEditorState({
    editor,
    selector: ({ editor }) => {
      const text = editor.getText({ blockSeparator: "\n" });
      return { words: countWords(text), characters: text.replace(/\n/g, "").length };
    },
  });
  return (
    <footer className="no-print sticky bottom-0 flex flex-wrap gap-x-4 border-t bg-background px-4 py-1.5 text-xs text-muted-foreground">
      <span>{words} {words === 1 ? "word" : "words"}</span>
      <span>{characters} {characters === 1 ? "character" : "characters"}</span>
      <span className="ml-auto">Last saved {format(new Date(savedAt), "MMM d, h:mm a")}</span>
    </footer>
  );
}
