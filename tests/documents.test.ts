import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { EMPTY_DOC, validateContent } from "@/lib/content";
import type { Db } from "@/lib/db";
import {
  createDocument,
  deleteDocument,
  getDocument,
  listCollaborators,
  listDocuments,
  renameDocument,
  saveContent,
  shareDocument,
  unshareDocument,
} from "@/lib/documents";
import { SCHEMA_SQL } from "@/lib/schema";

const [AVA, BEN, CHLOE] = ["u_ava", "u_ben", "u_chloe"];
const text = (value: string, marks?: { type: string }[]) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: value, ...(marks && { marks }) }] }],
});

let db: Db;
let id: string;

// Runs the production schema and SQL against an in-memory Postgres.
beforeAll(async () => {
  const pg = new PGlite();
  await pg.exec(SCHEMA_SQL);
  await pg.exec(SCHEMA_SQL); // must be safe to run on every cold start
  db = pg as unknown as Db;
});

beforeEach(async () => {
  await db.query("DELETE FROM documents");
  ({ id } = await createDocument(db, AVA, { title: "Plan", content: EMPTY_DOC }));
});

describe("access", () => {
  it("hides a private document from everyone but its owner", async () => {
    expect((await getDocument(db, AVA, id)).role).toBe("owner");
    await expect(getDocument(db, BEN, id)).rejects.toMatchObject({ status: 404 });
    await expect(saveContent(db, BEN, id, text("x"), 1)).rejects.toMatchObject({ status: 404 });
    expect(await listDocuments(db, BEN)).toEqual([]);
  });

  it("lets an editor write but not manage the document", async () => {
    await shareDocument(db, AVA, id, "BEN@example.com", "editor");
    await saveContent(db, BEN, id, text("from Ben"), 1);
    await renameDocument(db, BEN, id, "Plan v2");
    expect(await getDocument(db, AVA, id)).toMatchObject({ title: "Plan v2", content: text("from Ben") });

    await expect(deleteDocument(db, BEN, id)).rejects.toMatchObject({ status: 403 });
    await expect(listCollaborators(db, BEN, id)).rejects.toMatchObject({ status: 403 });
    await expect(shareDocument(db, BEN, id, "chloe@example.com", "editor")).rejects.toMatchObject({ status: 403 });
    await expect(getDocument(db, CHLOE, id)).rejects.toMatchObject({ status: 404 });
  });

  it("lets a viewer read but not write", async () => {
    await shareDocument(db, AVA, id, "ben@example.com", "viewer");
    expect((await getDocument(db, BEN, id)).role).toBe("viewer");
    await expect(saveContent(db, BEN, id, text("x"), 1)).rejects.toMatchObject({ status: 403 });
    await expect(renameDocument(db, BEN, id, "x")).rejects.toMatchObject({ status: 403 });
  });

  it("separates owned from shared, and applies role changes and removal", async () => {
    await shareDocument(db, AVA, id, "ben@example.com", "viewer");
    await shareDocument(db, AVA, id, "ben@example.com", "editor");
    expect(await listDocuments(db, AVA)).toMatchObject([{ role: "owner", shareCount: 1 }]);
    expect(await listDocuments(db, BEN)).toMatchObject([{ role: "editor", ownerName: "Ava Chen" }]);

    await unshareDocument(db, AVA, id, BEN);
    await expect(getDocument(db, BEN, id)).rejects.toMatchObject({ status: 404 });
  });

  it("rejects unknown emails, sharing with yourself and malformed ids", async () => {
    await expect(shareDocument(db, AVA, id, "nobody@example.com", "viewer")).rejects.toMatchObject({ status: 404 });
    await expect(shareDocument(db, AVA, id, "ava@example.com", "viewer")).rejects.toMatchObject({ status: 400 });
    await expect(getDocument(db, AVA, "not-a-uuid")).rejects.toMatchObject({ status: 404 });
  });
});

describe("saving", () => {
  it("preserves formatting", async () => {
    const content = validateContent(text("Important", [{ type: "bold" }, { type: "underline" }]));
    await saveContent(db, AVA, id, content, 1);
    expect((await getDocument(db, AVA, id)).content).toEqual(content);
  });

  it("refuses a stale save instead of overwriting newer work", async () => {
    await shareDocument(db, AVA, id, "ben@example.com", "editor");
    await saveContent(db, AVA, id, text("Ava's edit"), 1);
    await expect(saveContent(db, BEN, id, text("Ben's stale edit"), 1)).rejects.toMatchObject({
      status: 409,
      details: { currentVersion: 2 },
    });
    expect((await getDocument(db, BEN, id)).content).toEqual(text("Ava's edit"));
  });

  it("rejects content the editor could not have produced", () => {
    expect(() => validateContent({ type: "doc", content: [{ type: "script" }] })).toThrow("not valid");
    expect(() => validateContent({ type: "paragraph" })).toThrow("not valid");
    expect(() => validateContent(null)).toThrow("not valid");
  });
});
