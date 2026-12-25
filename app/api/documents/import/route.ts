import { createDocument } from "@/lib/documents";
import { AppError } from "@/lib/errors";
import { importFile } from "@/lib/import";
import { authed } from "@/lib/route";

export const POST = authed(async ({ request, db, user }) => {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new AppError(400, "Choose a file to upload.");
  const imported = await importFile(file.name, new Uint8Array(await file.arrayBuffer()));
  return createDocument(db, user.id, imported);
});
