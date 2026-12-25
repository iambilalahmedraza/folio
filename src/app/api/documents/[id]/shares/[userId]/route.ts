import { changeShare, listCollaborators, removeShare } from "@/lib/documents";
import { withUser } from "@/lib/route";
import { idSchema, permissionChangeSchema } from "@/lib/validations";

export const PATCH = withUser(async ({ request, user, params }) => {
  const { permission } = permissionChangeSchema.parse(await request.json());
  await changeShare(user.id, params.id, idSchema.parse(params.userId), permission);
  return listCollaborators(user.id, params.id);
});

export const DELETE = withUser(async ({ user, params }) => {
  await removeShare(user.id, params.id, idSchema.parse(params.userId));
  return listCollaborators(user.id, params.id);
});
