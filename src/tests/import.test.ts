import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { importFile } from "@/lib/import-utils";
import { MAX_UPLOAD_BYTES } from "@/lib/validations";

const bytes = (value: string) => new TextEncoder().encode(value);

describe("importFile", () => {
  it("keeps Markdown headings, marks and lists", async () => {
    const { title, content } = await importFile(
      "Notes.v2.md",
      bytes("# Title\n\nSome **bold** and *italic*.\n\n- one\n- two\n\n1. first\n\n#### Deep"),
    );
    expect(title).toBe("Notes.v2");
    expect(content.content?.map((node) => node.type)).toEqual([
      "heading", "paragraph", "bulletList", "orderedList", "heading",
    ]);
    expect(content.content?.[1].content).toContainEqual({ type: "text", text: "bold", marks: [{ type: "bold" }] });
    expect(content.content?.[4].attrs?.level).toBe(3);
  });

  it("strips scripts and unsafe links from Markdown", async () => {
    const { content } = await importFile(
      "evil.md",
      bytes('Hello\n\n<script>alert(1)</script>\n\n<iframe src="http://x"></iframe>\n\n[click](javascript:alert(1))'),
    );
    const json = JSON.stringify(content);
    expect(json).toContain("Hello");
    expect(json).toContain("click");
    expect(json).not.toMatch(/alert|iframe|javascript/);
  });

  it("keeps text paragraphs and line breaks, and treats markup as text", async () => {
    const { content } = await importFile("a.txt", bytes("one\r\ntwo\r\n\r\n<b>three</b>"));
    expect(content.content).toEqual([
      { type: "paragraph", content: [{ type: "text", text: "one" }, { type: "hardBreak" }, { type: "text", text: "two" }] },
      { type: "paragraph", content: [{ type: "text", text: "<b>three</b>" }] },
    ]);
  });

  it("keeps Word headings, bold, underline and lists", async () => {
    const { content } = await importFile("sample.docx", readFileSync("samples/sample.docx"));
    const json = JSON.stringify(content);
    expect(content.content?.[0]).toMatchObject({ type: "heading", attrs: { level: 1 } });
    expect(json).toContain('"type":"bold"');
    expect(json).toContain('"type":"underline"');
    expect(json).toContain('"type":"bulletList"');
  });

  it("rejects unsupported, empty, oversized and corrupt files", async () => {
    await expect(importFile("a.pdf", bytes("x"))).rejects.toMatchObject({ status: 415 });
    await expect(importFile("a.txt", bytes(""))).rejects.toMatchObject({ status: 400 });
    await expect(importFile("a.txt", new Uint8Array(MAX_UPLOAD_BYTES + 1))).rejects.toMatchObject({ status: 413 });
    await expect(importFile("a.txt", new Uint8Array([0xff, 0xfe, 0x00]))).rejects.toMatchObject({ status: 400 });
    await expect(importFile("a.docx", bytes("not a zip"))).rejects.toMatchObject({ status: 400 });
  });
});

