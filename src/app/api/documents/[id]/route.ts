import { validateContent } from "@/lib/content";
import { deleteDocument, getDocument, updateDocument } from "@/lib/documents";
import { withUser } from "@/lib/route";
import { updateSchema } from "@/lib/validations";

export const GET = withUser(({ user, params }) => getDocument(user.id, params.id));

export const PATCH = withUser(async ({ request, user, params }) => {
  const { content, ...changes } = updateSchema.parse(await request.json());
  return updateDocument(user.id, params.id, {
    ...changes,
    ...(content && { content: validateContent(content) }),
  });
});

export const DELETE = withUser(({ user, params }) => deleteDocument(user.id, params.id));
