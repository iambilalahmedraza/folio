import type { Role, SharePermission } from "@/types/document";
import { AppError } from "./errors";

export type Action = "view" | "edit" | "rename" | "share" | "delete";

/** The only place that defines what each role may do. Used by the API and the UI. */
const ALLOWED: Record<Role, readonly Action[]> = {
  owner: ["view", "edit", "rename", "share", "delete"],
  editor: ["view", "edit"],
  viewer: ["view"],
};

export function resolveRole(
  userId: string,
  ownerId: string,
  permission: SharePermission | null | undefined,
): Role | null {
  if (userId === ownerId) return "owner";
  return permission ?? null;
}

export function can(role: Role | null, action: Action): boolean {
  return role !== null && ALLOWED[role].includes(action);
}

/** Throws unless the role allows the action. */
export function authorize(role: Role | null, action: Action): asserts role is Role {
  // Having no access looks the same as a missing document, so ids can't be probed.
  if (role === null) throw new AppError(404, "This document doesn't exist, or you don't have access to it.");
  if (!can(role, action)) throw new AppError(403, "You don't have permission to do that.");
}
