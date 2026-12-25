import { z } from "zod";
import { listCollaborators, shareDocument, unshareDocument } from "@/lib/documents";
import { authed } from "@/lib/route";

const Share = z.object({
  email: z.string().trim().pipe(z.email("Enter a valid email address.")),
  role: z.enum(["viewer", "editor"], { error: "Role must be viewer or editor." }),
});

export const GET = authed(({ db, user, id }) => listCollaborators(db, user.id, id));

export const POST = authed(async ({ request, db, user, id }) => {
  const { email, role } = Share.parse(await request.json());
  await shareDocument(db, user.id, id, email, role);
  return listCollaborators(db, user.id, id);
});

export const DELETE = authed(async ({ request, db, user, id }) => {
  const { userId } = z.object({ userId: z.string() }).parse(await request.json());
  await unshareDocument(db, user.id, id, userId);
  return listCollaborators(db, user.id, id);
});
