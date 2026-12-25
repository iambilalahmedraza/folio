import { redirect } from "next/navigation";
import { Dashboard } from "@/components/Dashboard";
import { getDb } from "@/lib/db";
import { listDocuments } from "@/lib/documents";
import { getCurrentUser } from "@/lib/session";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <Dashboard user={user} documents={await listDocuments(await getDb(), user.id)} />;
}
