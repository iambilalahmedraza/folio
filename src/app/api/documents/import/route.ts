import { createDocument } from "@/lib/documents";
import { AppError } from "@/lib/errors";
import { importFile } from "@/lib/import-utils";
import { withUser } from "@/lib/route";

export const POST = withUser(async ({ request, user }) => {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new AppError(400, "Choose a file to import.");
  const { title, content } = await importFile(file.name, new Uint8Array(await file.arrayBuffer()));
  return createDocument(user.id, title, content);
}, 201);
