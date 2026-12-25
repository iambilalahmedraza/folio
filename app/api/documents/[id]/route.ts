import { z } from "zod";
import { validateContent } from "@/lib/content";
import { deleteDocument, getDocument, renameDocument, saveContent } from "@/lib/documents";
import { MAX_TITLE_LENGTH } from "@/lib/limits";
import { authed } from "@/lib/route";

const Patch = z.union(
  [
    z.object({ title: z.string().trim().min(1).max(MAX_TITLE_LENGTH) }),
    z.object({ content: z.unknown(), baseVersion: z.number().int().positive() }),
  ],
  { error: `Send a title of 1 to ${MAX_TITLE_LENGTH} characters, or content with its baseVersion.` },
);

export const GET = authed(({ db, user, id }) => getDocument(db, user.id, id));

export const PATCH = authed(async ({ request, db, user, id }) => {
  const patch = Patch.parse(await request.json());
  if ("title" in patch) return renameDocument(db, user.id, id, patch.title);
  return saveContent(db, user.id, id, validateContent(patch.content), patch.baseVersion);
});

export const DELETE = authed(({ db, user, id }) => deleteDocument(db, user.id, id));
