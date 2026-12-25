import { getCurrentUser, switchUser } from "@/lib/auth/session";
import { respond } from "@/lib/route";
import { sessionSchema } from "@/lib/validations";

export const GET = () => respond(getCurrentUser);

export const POST = (request: Request) =>
  respond(async () => switchUser(sessionSchema.parse(await request.json()).userId));
