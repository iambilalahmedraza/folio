import { z } from "zod";

export const MAX_TITLE_LENGTH = 200;
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const MAX_REVISION = 2 ** 31 - 2; // saving adds one, which must still fit a Postgres integer
export const IMPORT_EXTENSIONS = [".txt", ".md", ".docx"] as const;

export const idSchema = z.uuid("That id is not valid.");

export const titleSchema = z
  .string("Enter a title.")
  .trim()
  .min(1, "Enter a title.")
  .max(MAX_TITLE_LENGTH, `Titles can be up to ${MAX_TITLE_LENGTH} characters.`)
  .refine((title) => !title.includes("\0"), "That title contains a character that can't be saved.");

const permissionSchema = z.enum(["viewer", "editor"], "Permission must be viewer or editor.");

export const sessionSchema = z.strictObject({ userId: idSchema });
export const shareSchema = z.strictObject({ userId: idSchema, permission: permissionSchema });
export const permissionChangeSchema = z.strictObject({ permission: permissionSchema });

/**
 * Strict, so unknown fields such as owner_id are rejected rather than ignored.
 * Content must say which revision it was based on. A title does not need to.
 */
export const updateSchema = z
  .strictObject({
    title: titleSchema.optional(),
    content: z.record(z.string(), z.unknown(), "The document content is not valid.").optional(),
    revision: z.number().int().positive().max(MAX_REVISION).optional(),
  })
  .refine((body) => body.title !== undefined || body.content !== undefined, "Nothing to update.")
  .refine((body) => body.content === undefined || body.revision !== undefined, "Content needs a revision.");
