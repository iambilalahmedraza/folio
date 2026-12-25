import { addShare, listCollaborators } from "@/lib/documents";
import { withUser } from "@/lib/route";
import { shareSchema } from "@/lib/validations";

export const GET = withUser(({ user, params }) => listCollaborators(user.id, params.id));

export const POST = withUser(async ({ request, user, params }) => {
  const share = shareSchema.parse(await request.json());
  await addShare(user.id, params.id, share.userId, share.permission);
  return listCollaborators(user.id, params.id);
}, 201);
