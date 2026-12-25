"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { extensions } from "@/lib/content";
import { MAX_TITLE_LENGTH } from "@/lib/limits";
import type { DocumentDetail } from "@/lib/types";
import { ShareDialog } from "./ShareDialog";
import { Toolbar } from "./Toolbar";
import { useAutosave, type SaveState } from "./useAutosave";

const STATUS: Record<SaveState["kind"], string> = {
  saved: "All changes saved",
  pending: "Unsaved changes…",
  saving: "Saving…",
  error: "Not saved",
  conflict: "Not saved",
};

export function DocumentEditor({ doc }: { doc: DocumentDetail }) {
  const router = useRouter();
  const canEdit = doc.role !== "viewer";
  const [title, setTitle] = useState(doc.title);
  const [savedTitle, setSavedTitle] = useState(doc.title);
  const [titleError, setTitleError] = useState("");
  const [sharing, setSharing] = useState(false);
  const { state, change, flush, overwrite, discard } = useAutosave(doc.id, doc.version);

  const editor = useEditor({
    extensions,
    content: doc.content,
    editable: canEdit,
    immediatelyRender: false,
    editorProps: { attributes: { "aria-label": "Document content", class: "page" } },
    onUpdate: ({ editor }) => change(editor.getJSON()),
  });

  async function rename(): Promise<boolean> {
    const next = title.trim();
    if (!next || next === savedTitle) {
      setTitle(savedTitle);
      setTitleError("");
      return true;
    }
    try {
      await api(`/api/documents/${doc.id}`, "PATCH", { title: next });
      setTitle(next);
      setSavedTitle(next);
      setTitleError("");
      return true;
    } catch (e) {
      setTitleError(`Rename failed. ${errorMessage(e)}`);
      return false;
    }
  }

  async function goBack() {
    const saved = await flush();
    if (saved || confirm("Some changes are not saved. Leave anyway?")) router.push("/");
  }

  function reload() {
    discard();
    window.location.reload();
  }

  return (
    <div className="editor-shell">
      <header className="topbar">
        <button onClick={goBack}>← Documents</button>
        <input
          className="title"
          aria-label="Document title"
          value={title}
          maxLength={MAX_TITLE_LENGTH}
          readOnly={!canEdit}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={rename}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
        <span className="muted status" role="status">{canEdit ? STATUS[state.kind] : "View only"}</span>
        {doc.role === "owner" ? (
          <button className="primary" onClick={() => setSharing(true)}>Share</button>
        ) : (
          <span className="badge shared">Shared by {doc.ownerName}</span>
        )}
      </header>

      {titleError && <p className="banner" role="alert">{titleError}</p>}
      {state.kind === "error" && (
        <p className="banner" role="alert">
          {state.message} Your changes are still in this tab. <button onClick={flush}>Try again</button>
        </p>
      )}
      {state.kind === "conflict" && (
        <p className="banner" role="alert">
          Someone else saved a newer version, so your latest changes are not saved.
          <button onClick={reload}>Load their version</button>
          <button onClick={() => overwrite(state.currentVersion)}>Replace with mine</button>
        </p>
      )}

      {editor && canEdit && <Toolbar editor={editor} />}
      <EditorContent editor={editor} className="canvas" />
      {sharing && <ShareDialog documentId={doc.id} onClose={() => setSharing(false)} />}
    </div>
  );
}
