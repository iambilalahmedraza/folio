import { LoginForm } from "@/components/LoginForm";
import { getDb } from "@/lib/db";
import { listUsers } from "@/lib/documents";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  return <LoginForm users={await listUsers(await getDb())} />;
}
