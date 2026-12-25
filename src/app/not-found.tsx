import { FileQuestion } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center">
      <EmptyState icon={FileQuestion} title="Page not found" description="This address doesn't match anything in Folio.">
        <Button asChild><Link href="/dashboard">Back to workspace</Link></Button>
      </EmptyState>
    </main>
  );
}
