"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api, errorMessage } from "@/lib/api";
import { MAX_TITLE_LENGTH, titleSchema } from "@/lib/validations";
import type { DocumentSummary } from "@/types/document";

export function RenameDialog({
  doc,
  onClose,
  onRenamed,
}: {
  doc: DocumentSummary;
  onClose: () => void;
  onRenamed: () => void;
}) {
  const [title, setTitle] = useState(doc.title);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = titleSchema.safeParse(title);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setBusy(true);
    try {
      await api(`/api/documents/${doc.id}`, "PATCH", { title: parsed.data });
      toast.success("Document renamed");
      onRenamed();
      onClose();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename document</DialogTitle>
          <DialogDescription>Everyone with access will see the new title.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div>
            <Input
              aria-label="Document title"
              aria-invalid={!!error}
              aria-describedby="rename-error"
              value={title}
              maxLength={MAX_TITLE_LENGTH}
              onFocus={(event) => event.target.select()}
              onChange={(event) => {
                setTitle(event.target.value);
                setError("");
              }}
            />
            <p id="rename-error" role="alert" className="mt-1 text-xs text-destructive">{error}</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button disabled={busy}>Rename</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
