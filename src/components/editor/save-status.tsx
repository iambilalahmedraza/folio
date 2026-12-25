import { Check, CircleAlert, Eye, Loader2 } from "lucide-react";
import type { SaveState } from "@/hooks/use-autosave";

export function SaveStatus({ state, readOnly, onRetry }: { state: SaveState; readOnly: boolean; onRetry: () => void }) {
  if (readOnly) {
    return (
      <span className="flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs text-zinc-600">
        <Eye className="size-3.5" aria-hidden /> View only
      </span>
    );
  }
  return (
    <span role="status" title={"message" in state ? state.message : undefined} className="flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground">
      {state.kind === "saved" && <><Check className="size-3.5 text-success" aria-hidden /> Saved</>}
      {state.kind === "pending" && "Unsaved changes"}
      {state.kind === "saving" && <><Loader2 className="size-3.5 animate-spin" aria-hidden /> Saving…</>}
      {state.kind === "failed" && (
        <span className="flex items-center gap-1 text-destructive">
          <CircleAlert className="size-3.5" aria-hidden /> Save failed —
          <button type="button" className="font-medium underline underline-offset-2" onClick={onRetry}>Retry</button>
        </span>
      )}
      {(state.kind === "conflict" || state.kind === "blocked") && (
        <span className="flex items-center gap-1 text-destructive"><CircleAlert className="size-3.5" aria-hidden /> Not saved</span>
      )}
    </span>
  );
}
