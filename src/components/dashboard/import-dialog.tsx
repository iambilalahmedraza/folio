"use client";

import { FileText, Loader2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { IMPORT_EXTENSIONS, MAX_UPLOAD_BYTES } from "@/lib/validations";

function checkFile(file: File): string {
  if (!IMPORT_EXTENSIONS.some((extension) => file.name.toLowerCase().endsWith(extension))) {
    return "Unsupported file type. Choose a .txt, .md or .docx file.";
  }
  if (file.size > MAX_UPLOAD_BYTES) return "Files must be 2 MB or smaller.";
  if (file.size === 0) return "That file is empty.";
  return "";
}

export function ImportDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File>();
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  function choose(next?: File) {
    if (!next) return;
    const problem = checkFile(next);
    setError(problem);
    setFile(problem ? undefined : next);
  }

  async function submit() {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const { id } = await api<{ id: string }>("/api/documents/import", "POST", form);
      toast.success(`Imported ${file.name}`);
      router.push(`/documents/${id}`);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Import a file</DialogTitle>
          <DialogDescription>Its contents become a new document you can edit.</DialogDescription>
        </DialogHeader>
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (!busy) choose(event.dataTransfer.files[0]);
          }}
          className={cn(
            "flex flex-col items-center rounded-lg border border-dashed px-4 py-8 text-center transition-colors",
            dragging ? "border-primary bg-accent" : "border-zinc-300",
          )}
        >
          <Upload className="size-5 text-muted-foreground" aria-hidden />
          <p className="mt-2">Drag a file here, or</p>
          <Button variant="outline" size="sm" className="mt-2" disabled={busy} onClick={() => input.current?.click()}>
            Browse files
          </Button>
          <p className="mt-3 text-xs text-muted-foreground">.txt, .md or .docx, up to 2 MB. Images are not imported.</p>
          <input
            ref={input}
            type="file"
            hidden
            aria-label="File to import"
            accept={IMPORT_EXTENSIONS.join(",")}
            onChange={(event) => {
              choose(event.target.files?.[0]);
              event.target.value = ""; // allow choosing the same file again
            }}
          />
        </div>
        {file && (
          <p className="flex items-center gap-2 text-sm">
            <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="truncate">{file.name}</span>
          </p>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={submit} disabled={!file || busy}>
            {busy && <Loader2 className="animate-spin" aria-hidden />} {busy ? "Importing…" : "Import"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
