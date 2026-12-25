import "server-only";
import type { JSONContent } from "@tiptap/core";
import type { Collaborator, DocumentDetail, DocumentSummary, Role, SharePermission } from "@/types/document";
import { toPlainText } from "./content";
import { AppError } from "./errors";
import { authorize, resolveRole, type Action } from "./permissions";
import { getSupabase } from "./supabase/server";
import { toUser, USER_COLUMNS, type UserRow } from "./users";
import { idSchema } from "./validations";

/**
 * Every document query lives here. Each function takes the acting user and
 * authorizes them first, because the service role bypasses row-level security.
 */

const PREVIEW_LENGTH = 140;
const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";

/** Returns the user's role, or throws if it does not allow the action. */
async function authorizeDocument(userId: string, documentId: string, action: Action): Promise<Role> {
  let role: Role | null = null;
  if (idSchema.safeParse(documentId).success) {
    const { data, error } = await getSupabase()
      .from("documents")
      .select("owner_id, document_shares(permission)")
      .eq("id", documentId)
      .eq("document_shares.user_id", userId)
      .maybeSingle();
    if (error) throw error;
    if (data) {
      const shares = data.document_shares as { permission: SharePermission }[];
      role = resolveRole(userId, data.owner_id, shares[0]?.permission);
    }
  }
  authorize(role, action);
  return role;
}

export async function listDocuments(userId: string): Promise<DocumentSummary[]> {
  const db = getSupabase();
  const shared = await db.from("document_shares").select("document_id").eq("user_id", userId);
  if (shared.error) throw shared.error;

  const sharedIds = shared.data.map((share) => share.document_id);
  const { data, error } = await db
    .from("documents")
    .select(
      `id, title, plain_text, created_at, updated_at, owner:users!owner_id(${USER_COLUMNS}),
       document_shares(user_id, permission), document_stars(user_id)`,
    )
    .or(`owner_id.eq.${userId}${sharedIds.length ? `,id.in.(${sharedIds.join(",")})` : ""}`)
    .order("updated_at", { ascending: false });
  if (error) throw error;

  const rows = data as unknown as {
    id: string;
    title: string;
    plain_text: string;
    created_at: string;
    updated_at: string;
    owner: UserRow;
    document_shares: { user_id: string; permission: SharePermission }[];
    document_stars: { user_id: string }[];
  }[];

  return rows.flatMap((row) => {
    const share = row.document_shares.find((s) => s.user_id === userId);
    const role = resolveRole(userId, row.owner.id, share?.permission);
    if (!role) return []; // access was revoked between the two queries
    return {
      id: row.id,
      title: row.title,
      preview: row.plain_text.slice(0, PREVIEW_LENGTH),
      owner: toUser(row.owner),
      role,
      isShared: row.document_shares.length > 0,
      isStarred: row.document_stars.some((star) => star.user_id === userId),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  });
}

export async function getDocument(userId: string, documentId: string): Promise<DocumentDetail> {
  const role = await authorizeDocument(userId, documentId, "view");
  const { data, error } = await getSupabase()
    .from("documents")
    .select(
      `id, title, content, revision, updated_at, owner:users!owner_id(${USER_COLUMNS}),
       document_shares(permission, user:users(${USER_COLUMNS})), document_stars(user_id)`,
    )
    .eq("id", documentId)
    .maybeSingle();
  if (error) throw error;
  if (!data) authorize(null, "view"); // deleted since the check above

  const row = data as unknown as {
    id: string;
    title: string;
    content: JSONContent;
    revision: number;
    updated_at: string;
    owner: UserRow;
    document_shares: { permission: SharePermission; user: UserRow }[];
    document_stars: { user_id: string }[];
  };
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    revision: row.revision,
    owner: toUser(row.owner),
    collaborators: row.document_shares.map((s) => ({ ...toUser(s.user), permission: s.permission })),
    role,
    isStarred: row.document_stars.some((star) => star.user_id === userId),
    updatedAt: row.updated_at,
  };
}

export async function createDocument(userId: string, title: string, content: JSONContent): Promise<{ id: string }> {
  const { data, error } = await getSupabase()
    .from("documents")
    .insert({ owner_id: userId, title, content, plain_text: toPlainText(content) })
    .select("id")
    .single();
  if (error) throw error;
  return data;
}

/**
 * Content is saved only if the document is still at the revision the edit was
 * based on. Title-only changes leave the revision alone, so renaming from the
 * dashboard doesn't conflict with someone who is writing.
 */
export async function updateDocument(
  userId: string,
  documentId: string,
  changes: { title?: string; content?: JSONContent; revision?: number },
): Promise<{ revision: number; updatedAt: string }> {
  const { title, content, revision } = changes;
  if (content) await authorizeDocument(userId, documentId, "edit");
  if (title !== undefined) await authorizeDocument(userId, documentId, "rename");

  const values = {
    ...(title !== undefined && { title }),
    ...(content && { content, plain_text: toPlainText(content), revision: revision! + 1 }),
  };
  let query = getSupabase().from("documents").update(values).eq("id", documentId);
  if (content) query = query.eq("revision", revision!);
  const { data, error } = await query.select("revision, updated_at").maybeSingle();
  if (error) throw error;
  if (data) return { revision: data.revision, updatedAt: data.updated_at };

  const current = await getDocument(userId, documentId); // throws 404 if it was deleted
  throw new AppError(409, "Someone else saved a newer version.", { currentRevision: current.revision });
}

export async function deleteDocument(userId: string, documentId: string) {
  await authorizeDocument(userId, documentId, "delete");
  const { error } = await getSupabase().from("documents").delete().eq("id", documentId);
  if (error) throw error;
}

export async function setStar(userId: string, documentId: string, starred: boolean) {
  await authorizeDocument(userId, documentId, "view");
  const key = { document_id: documentId, user_id: userId };
  const stars = getSupabase().from("document_stars");
  const { error } = await (starred ? stars.upsert(key, { ignoreDuplicates: true }) : stars.delete().match(key));
  if (error) throw error;
}

export async function listCollaborators(userId: string, documentId: string): Promise<Collaborator[]> {
  await authorizeDocument(userId, documentId, "share");
  return (await getDocument(userId, documentId)).collaborators;
}

export async function addShare(
  userId: string,
  documentId: string,
  targetUserId: string,
  permission: SharePermission,
) {
  await authorizeDocument(userId, documentId, "share");
  // Only the owner can share, so sharing with the owner means sharing with yourself.
  if (targetUserId === userId) throw new AppError(400, "You already own this document.");
  const { error } = await getSupabase()
    .from("document_shares")
    .insert({ document_id: documentId, user_id: targetUserId, permission });
  if (error?.code === UNIQUE_VIOLATION) throw new AppError(409, "That person already has access.");
  if (error?.code === FOREIGN_KEY_VIOLATION) throw new AppError(404, "That person or document no longer exists.");
  if (error) throw error;
}

export async function changeShare(
  userId: string,
  documentId: string,
  targetUserId: string,
  permission: SharePermission,
) {
  await authorizeDocument(userId, documentId, "share");
  const { data, error } = await getSupabase()
    .from("document_shares")
    .update({ permission })
    .match({ document_id: documentId, user_id: targetUserId })
    .select("id");
  if (error) throw error;
  if (!data.length) throw new AppError(404, "That person doesn't have access.");
}

export async function removeShare(userId: string, documentId: string, targetUserId: string) {
  await authorizeDocument(userId, documentId, "share");
  const db = getSupabase();
  const target = { document_id: documentId, user_id: targetUserId };
  const { error } = await db.from("document_shares").delete().match(target);
  if (error) throw error;
}
