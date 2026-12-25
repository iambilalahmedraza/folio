import { respond } from "@/lib/route";
import { listUsers } from "@/lib/users";

export const dynamic = "force-dynamic";

export const GET = () => respond(listUsers);
