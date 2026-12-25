"use client";

import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { normalizeUrl } from "@/lib/document-utils";

export function LinkDialog({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const existing: string = editor.getAttributes("link").href ?? "";
  const [url, setUrl] = useState(existing);
  const [error, setError] = useState("");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const href = normalizeUrl(url);
    if (!href) return setError("Enter a web address or a mailto: link.");
    if (editor.state.selection.empty && !existing) {
      editor.commands.insertContent({ type: "text", text: url.trim(), marks: [{ type: "link", attrs: { href } }] });
    } else {
      editor.chain().extendMarkRange("link").setLink({ href }).run();
    }
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          editor.commands.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{existing ? "Edit link" : "Insert link"}</DialogTitle>
          <DialogDescription>Applies to the selected text, or inserts the address.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div>
            <Input
              aria-label="Link address"
              aria-invalid={!!error}
              placeholder="https://example.com"
              value={url}
              onChange={(event) => {
                setUrl(event.target.value);
                setError("");
              }}
            />
            <p role="alert" className="mt-1 text-xs text-destructive">{error}</p>
          </div>
          <DialogFooter>
            {existing && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  editor.chain().extendMarkRange("link").unsetLink().run();
                  onClose();
                }}
              >
                Remove link
              </Button>
            )}
            <Button>Apply</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
