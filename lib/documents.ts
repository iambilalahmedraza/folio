import type { JSONContent } from "@tiptap/core";
import type { Db } from "./db";
import { AppError } from "./errors";
import type { Collaborator, DocumentDetail, DocumentSummary, Role, ShareRole, User } from "./types";

/**
 * All document access goes through this file, and every function takes the
 * acting user, so permission checks cannot be skipped by a route.
 */

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Missing and forbidden look the same, so ids cannot be probed. */
const notFound = () => new AppError(404, "Document not found, or you no longer have access.");

async function getRole(db: Db, userId: string, documentId: string): Promise<Role> {
  if (!UUID.test(documentId)) throw notFound();
  const { rows } = await db.query<{ role: Role | null }>(
    `SELECT CASE WHEN d.owner_id = $1 THEN 'owner' ELSE s.role END AS role
       FROM documents d
       LEFT JOIN shares s ON s.document_id = d.id AND s.user_id = $1
      WHERE d.id = $2`,
    [userId, documentId],
  );
  const role = rows[0]?.role;
  if (!role) throw notFound();
  return role;
}

async function requireOwner(db: Db, userId: string, documentId: string) {
  if ((await getRole(db, userId, documentId)) !== "owner") {
    throw new AppError(403, "Only the owner can do that.");
  }
}

export async function listUsers(db: Db): Promise<User[]> {
  return (await db.query<User>("SELECT id, name, email FROM users ORDER BY name")).rows;
}

export async function findUser(db: Db, userId: string): Promise<User | null> {
  const { rows } = await db.query<User>("SELECT id, name, email FROM users WHERE id = $1", [userId]);
  return rows[0] ?? null;
}

export async function listDocuments(db: Db, userId: string): Promise<DocumentSummary[]> {
  const { rows } = await db.query<Omit<DocumentSummary, "updatedAt"> & { updatedAt: Date }>(
    `SELECT d.id, d.title, u.name AS "ownerName", d.updated_at AS "updatedAt",
            CASE WHEN d.owner_id = $1 THEN 'owner' ELSE s.role END AS role,
            (SELECT count(*)::int FROM shares WHERE document_id = d.id) AS "shareCount"
       FROM documents d
       JOIN users u ON u.id = d.owner_id
       LEFT JOIN shares s ON s.document_id = d.id AND s.user_id = $1
      WHERE d.owner_id = $1 OR s.user_id IS NOT NULL
      ORDER BY d.updated_at DESC`,
    [userId],
  );
  return rows.map((row) => ({ ...row, updatedAt: row.updatedAt.toISOString() }));
}

export async function getDocument(db: Db, userId: string, documentId: string): Promise<DocumentDetail> {
  const role = await getRole(db, userId, documentId);
  const { rows } = await db.query<Omit<DocumentDetail, "role">>(
    `SELECT d.id, d.title, d.content, d.version, u.name AS "ownerName"
       FROM documents d JOIN users u ON u.id = d.owner_id
      WHERE d.id = $1`,
    [documentId],
  );
  if (!rows[0]) throw notFound();
  return { ...rows[0], role };
}

export async function createDocument(
  db: Db,
  userId: string,
  input: { title: string; content: JSONContent },
): Promise<{ id: string }> {
  const { rows } = await db.query<{ id: string }>(
    "INSERT INTO documents (owner_id, title, content) VALUES ($1, $2, $3::jsonb) RETURNING id",
    [userId, input.title, JSON.stringify(input.content)],
  );
  return rows[0];
}

export async function renameDocument(db: Db, userId: string, documentId: string, title: string) {
  if ((await getRole(db, userId, documentId)) === "viewer") {
    throw new AppError(403, "You have view-only access.");
  }
  await db.query("UPDATE documents SET title = $2, updated_at = now() WHERE id = $1", [documentId, title]);
}

/**
 * Saves only if the document is still at `baseVersion`. Otherwise someone else
 * saved first, and the caller must choose instead of silently overwriting.
 */
export async function saveContent(
  db: Db,
  userId: string,
  documentId: string,
  content: JSONContent,
  baseVersion: number,
): Promise<{ version: number }> {
  if ((await getRole(db, userId, documentId)) === "viewer") {
    throw new AppError(403, "You have view-only access.");
  }
  const { rows } = await db.query<{ version: number }>(
    `UPDATE documents
        SET content = $2::jsonb, version = version + 1, updated_at = now()
      WHERE id = $1 AND version = $3
      RETURNING version`,
    [documentId, JSON.stringify(content), baseVersion],
  );
  if (rows[0]) return rows[0];

  const current = await getDocument(db, userId, documentId);
  throw new AppError(409, "Someone else changed this document.", { currentVersion: current.version });
}

export async function deleteDocument(db: Db, userId: string, documentId: string) {
  await requireOwner(db, userId, documentId);
  await db.query("DELETE FROM documents WHERE id = $1", [documentId]);
}

export async function listCollaborators(db: Db, userId: string, documentId: string): Promise<Collaborator[]> {
  await requireOwner(db, userId, documentId);
  const { rows } = await db.query<Collaborator>(
    `SELECT u.id, u.name, u.email, s.role
       FROM shares s JOIN users u ON u.id = s.user_id
      WHERE s.document_id = $1 ORDER BY u.name`,
    [documentId],
  );
  return rows;
}

/** Grants access, or changes the role if the person already has access. */
export async function shareDocument(
  db: Db,
  userId: string,
  documentId: string,
  email: string,
  role: ShareRole,
) {
  await requireOwner(db, userId, documentId);
  const { rows } = await db.query<{ id: string }>("SELECT id FROM users WHERE email = lower($1)", [email]);
  const target = rows[0];
  if (!target) throw new AppError(404, "No user has that email address.");
  if (target.id === userId) throw new AppError(400, "You already own this document.");
  await db.query(
    `INSERT INTO shares (document_id, user_id, role) VALUES ($1, $2, $3)
     ON CONFLICT (document_id, user_id) DO UPDATE SET role = excluded.role`,
    [documentId, target.id, role],
  );
}

export async function unshareDocument(db: Db, userId: string, documentId: string, targetUserId: string) {
  await requireOwner(db, userId, documentId);
  await db.query("DELETE FROM shares WHERE document_id = $1 AND user_id = $2", [documentId, targetUserId]);
}
