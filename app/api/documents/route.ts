import { EMPTY_DOC } from "@/lib/content";
import { createDocument } from "@/lib/documents";
import { authed } from "@/lib/route";

export const POST = authed(({ db, user }) =>
  createDocument(db, user.id, { title: "Untitled document", content: EMPTY_DOC }),
);
