import type { JSONContent } from "@tiptap/core";
import { generateJSON } from "@tiptap/html";
import mammoth from "mammoth";
import { marked } from "marked";
import sanitizeHtml from "sanitize-html";
import { EMPTY_DOC, extensions, validateContent } from "./content";
import { AppError } from "./errors";
import { MAX_TITLE_LENGTH, MAX_UPLOAD_BYTES } from "./validations";

/** Turns an uploaded file into a title and editor content. */
export async function importFile(
  filename: string,
  bytes: Uint8Array,
): Promise<{ title: string; content: JSONContent }> {
  if (bytes.byteLength > MAX_UPLOAD_BYTES) throw new AppError(413, "Files must be 2 MB or smaller.");
  if (bytes.byteLength === 0) throw new AppError(400, "That file is empty.");

  const extension = filename.toLowerCase().match(/\.[^.]+$/)?.[0];
  const title = filename.replace(/\.[^.]+$/, "").trim().slice(0, MAX_TITLE_LENGTH) || "Untitled document";

  switch (extension) {
    case ".txt":
      return { title, content: textToContent(decode(bytes)) };
    case ".md":
      return { title, content: htmlToContent(await marked.parse(decode(bytes))) };
    case ".docx":
      return { title, content: htmlToContent(await docxToHtml(bytes)) };
    default:
      throw new AppError(415, "Unsupported file type. Upload a .txt, .md or .docx file.");
  }
}

function decode(bytes: Uint8Array): string {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (text.includes("\0")) throw new Error("Binary content");
    return text;
  } catch {
    throw new AppError(400, "That file is not readable as UTF-8 text.");
  }
}

async function docxToHtml(bytes: Uint8Array): Promise<string> {
  try {
    // Mammoth ignores underline unless it is mapped.
    const result = await mammoth.convertToHtml({ buffer: Buffer.from(bytes) }, { styleMap: ["u => u"] });
    return result.value;
  } catch {
    throw new AppError(400, "That file could not be read as a Word document.");
  }
}

function textToContent(text: string): JSONContent {
  const paragraphs = text.replace(/\r\n?/g, "\n").split(/\n{2,}/).filter((p) => p.trim());
  if (!paragraphs.length) return EMPTY_DOC;
  return validateContent({
    type: "doc",
    content: paragraphs.map((paragraph) => ({
      type: "paragraph",
      content: paragraph.split("\n").flatMap((line, index) => [
        ...(index > 0 ? [{ type: "hardBreak" }] : []),
        ...(line ? [{ type: "text", text: line }] : []),
      ]),
    })),
  });
}

/** Markdown may contain raw HTML, so it is sanitized before any DOM parses it. */
function htmlToContent(html: string): JSONContent {
  const clean = sanitizeHtml(html, {
    allowedTags: [
      "h1", "h2", "h3", "h4", "h5", "h6", "p", "br", "hr", "ul", "ol", "li", "blockquote",
      "pre", "code", "strong", "b", "em", "i", "u", "s", "del", "a",
      "table", "thead", "tbody", "tr", "th", "td",
    ],
    allowedAttributes: { a: ["href"], ol: ["start"] },
    allowedSchemes: ["http", "https", "mailto"],
    // The editor has three heading levels; keep deeper ones as headings.
    transformTags: { h4: "h3", h5: "h3", h6: "h3" },
  });
  if (!clean.trim()) return EMPTY_DOC;
  return validateContent(generateJSON(clean, extensions));
}
