import { getSchema, type JSONContent } from "@tiptap/core";
import { Node } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";
import { AppError } from "./errors";

/** One extension list for the editor, the importer and server-side validation. */
export const extensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    link: { openOnClick: "whenNotEditable" },
  }),
];

export const EMPTY_DOC: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };

const schema = getSchema(extensions);

/** Rejects anything the editor could not have produced. */
export function validateContent(content: unknown): JSONContent {
  try {
    const node = Node.fromJSON(schema, content as JSONContent);
    if (node.type.name !== "doc") throw new Error("Root must be a doc");
    node.check();
    return node.toJSON();
  } catch {
    throw new AppError(400, "The document content is not valid.");
  }
}

/** Text only, for dashboard previews. */
export function toPlainText(content: JSONContent): string {
  const node = Node.fromJSON(schema, content);
  return node.textBetween(0, node.content.size, " ", " ").replace(/\s+/g, " ").trim();
}
