import "server-only";
import { cookies } from "next/headers";
import { findUser } from "@/lib/users";
import { AppError } from "@/lib/errors";
import { idSchema } from "@/lib/validations";
import type { User } from "@/types/user";

const COOKIE = "folio_demo_user";
const DEFAULT_USER_ID = "11111111-1111-4111-8111-111111111111"; // Bilal Ahmed

/**
 * Simulated sign-in. Anyone may pick any seeded account, so this shows how
 * permissions behave but does not prove who the visitor is.
 */
export async function getCurrentUser(): Promise<User> {
  const selected = idSchema.safeParse((await cookies()).get(COOKIE)?.value);
  const user = (selected.success && (await findUser(selected.data))) || (await findUser(DEFAULT_USER_ID));
  if (!user) throw new Error("Demo users are missing. Run supabase/seed.sql.");
  return user;
}

export async function switchUser(userId: string): Promise<User> {
  const user = await findUser(userId);
  if (!user) throw new AppError(404, "That demo account doesn't exist.");
  (await cookies()).set(COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return user;
}
