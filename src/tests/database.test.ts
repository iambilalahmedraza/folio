import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, expect, it } from "vitest";
import { toPlainText, validateContent } from "@/lib/content";

const migration = readFileSync("supabase/migrations/001_initial_schema.sql", "utf8");
const seed = readFileSync("supabase/seed.sql", "utf8");
const ROADMAP = "a0000000-0000-4000-8000-000000000001";
const SARAH = "22222222-2222-4222-8222-222222222222";

let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  // Supabase provides these roles; plain Postgres does not.
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
  await db.exec(migration);
  await db.exec(seed);
});

it("seeds content the editor accepts, with matching previews", async () => {
  const { rows } = await db.query<{ content: unknown; plain_text: string }>("select content, plain_text from documents");
  expect(rows).toHaveLength(5);
  for (const row of rows) expect(toPlainText(validateContent(row.content))).toBe(row.plain_text);
});

it("does not overwrite edited documents when seeded again", async () => {
  await db.query("update documents set title = 'Edited' where id = $1", [ROADMAP]);
  await db.exec(seed);
  const { rows } = await db.query<{ title: string }>("select title from documents where id = $1", [ROADMAP]);
  expect(rows[0].title).toBe("Edited");
});

it("rejects duplicate shares and unknown permissions", async () => {
  const insert = "insert into document_shares (document_id, user_id, permission) values ($1, $2, $3)";
  await expect(db.query(insert, [ROADMAP, SARAH, "viewer"])).rejects.toMatchObject({ code: "23505" });
  await expect(
    db.query(insert, [ROADMAP, "33333333-3333-4333-8333-333333333333", "admin"]),
  ).rejects.toMatchObject({ code: "23514" });
});

it("denies the browser-facing role direct access", async () => {
  await db.exec("set role anon");
  await expect(db.query("select * from documents")).rejects.toThrow("permission denied");
  await db.exec("reset role");
});
