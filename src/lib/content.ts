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

// The schemes Tiptap allows, so a link the editor accepts can always be saved.
const LINK_PROTOCOLS = ["http", "https", "ftp", "ftps", "mailto", "tel", "callto", "sms", "cid", "xmpp"];

function isSafeHref(href: unknown): boolean {
  if (typeof href !== "string") return href === null;
  try {
    // Parsed the way a browser would, so whitespace can't disguise a scheme.
    return LINK_PROTOCOLS.includes(new URL(href, "https://relative.invalid").protocol.slice(0, -1));
  } catch {
    return true; // not a URL, so it can't be followed
  }
}

/** Rejects anything the editor could not have produced. */
export function validateContent(content: unknown): JSONContent {
  try {
    const node = Node.fromJSON(schema, content as JSONContent);
    if (node.type.name !== "doc") throw new Error("Root must be a doc");
    node.check();
    node.descendants((child) => {
      if (child.marks.some((mark) => mark.type.name === "link" && !isSafeHref(mark.attrs.href))) {
        throw new Error("Unsafe link");
      }
    });
    const json = node.toJSON();
    JSON.stringify(json, (_key, value) => {
      if (typeof value === "string" && value.includes("\0")) throw new Error("Postgres can't store null characters");
      return value;
    });
    return json;
  } catch {
    throw new AppError(400, "The document content is not valid.");
  }
}

/** Text only, for dashboard previews. */
export function toPlainText(content: JSONContent): string {
  const node = Node.fromJSON(schema, content);
  return node.textBetween(0, node.content.size, " ", " ").replace(/\s+/g, " ").trim();
}
