import { EMPTY_DOC } from "@/lib/content";
import { createDocument, listDocuments } from "@/lib/documents";
import { withUser } from "@/lib/route";

export const GET = withUser(({ user }) => listDocuments(user.id));

export const POST = withUser(({ user }) => createDocument(user.id, "Untitled document", EMPTY_DOC), 201);
