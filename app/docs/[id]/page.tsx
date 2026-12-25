import { redirect } from "next/navigation";
import { DocumentView } from "@/components/DocumentView";
import { getCurrentUser } from "@/lib/session";

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await getCurrentUser())) redirect("/login");
  const { id } = await params;
  return <DocumentView key={id} id={id} />;
}
