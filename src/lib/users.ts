import "server-only";
import type { User } from "@/types/user";
import { getSupabase } from "./supabase/server";

export const USER_COLUMNS = "id, name, email, avatar_color";

export interface UserRow {
  id: string;
  name: string;
  email: string;
  avatar_color: string | null;
}

export const toUser = (row: UserRow): User => ({
  id: row.id,
  name: row.name,
  email: row.email,
  avatarColor: row.avatar_color ?? "#71717A",
});

export async function listUsers(): Promise<User[]> {
  const { data, error } = await getSupabase().from("users").select(USER_COLUMNS).order("created_at").order("id");
  if (error) throw error;
  return (data as UserRow[]).map(toUser);
}

export async function findUser(id: string): Promise<User | null> {
  const { data, error } = await getSupabase().from("users").select(USER_COLUMNS).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? toUser(data as UserRow) : null;
}
