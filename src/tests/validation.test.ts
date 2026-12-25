import { describe, expect, it } from "vitest";
import { EMPTY_DOC, validateContent } from "@/lib/content";
import { MAX_TITLE_LENGTH, shareSchema, titleSchema, updateSchema } from "@/lib/validations";

const userId = "22222222-2222-4222-8222-222222222222";

describe("validation", () => {
  it("trims titles and rejects empty or overlong ones", () => {
    expect(titleSchema.parse("  Plan ")).toBe("Plan");
    expect(titleSchema.safeParse("   ").success).toBe(false);
    expect(titleSchema.safeParse("x".repeat(MAX_TITLE_LENGTH + 1)).success).toBe(false);
  });

  it("accepts only viewer and editor permissions", () => {
    expect(shareSchema.safeParse({ userId, permission: "editor" }).success).toBe(true);
    expect(shareSchema.safeParse({ userId, permission: "owner" }).success).toBe(false);
  });

  it("rejects unknown fields and content without a revision", () => {
    expect(updateSchema.safeParse({ title: "Plan", owner_id: userId }).success).toBe(false);
    expect(updateSchema.safeParse({ content: EMPTY_DOC }).success).toBe(false);
    expect(updateSchema.safeParse({}).success).toBe(false);
    expect(updateSchema.safeParse({ content: EMPTY_DOC, revision: 1 }).success).toBe(true);
  });

  it("rejects content the editor could not have produced", () => {
    expect(validateContent(EMPTY_DOC)).toEqual(EMPTY_DOC);
    expect(() => validateContent({ type: "doc", content: [{ type: "script" }] })).toThrow("not valid");
    expect(() => validateContent({ type: "paragraph" })).toThrow("not valid");
  });

  it("rejects values Postgres can't store", () => {
    const text = (value: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: value }] }] });
    expect(() => validateContent(text("a\0b"))).toThrow("not valid");
    expect(() => validateContent(text("a literal \\u0000 is fine"))).not.toThrow();
    expect(titleSchema.safeParse("a\0b").success).toBe(false);
    expect(updateSchema.safeParse({ content: EMPTY_DOC, revision: Number.MAX_SAFE_INTEGER }).success).toBe(false);
  });

  it("rejects links that could run code, and keeps ordinary ones", () => {
    const link = (href: string) => ({
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "x", marks: [{ type: "link", attrs: { href } }] }] }],
    });
    for (const href of ["javascript:alert(1)", " java\nscript:alert(1)", "data:text/html,x"]) {
      expect(() => validateContent(link(href)), href).toThrow("not valid");
    }
    for (const href of ["https://example.com", "mailto:a@example.com", "tel:123", "/relative", "#section"]) {
      expect(() => validateContent(link(href)), href).not.toThrow();
    }
  });
});
