import type { JSONContent } from "@tiptap/core";
import type { User } from "./user";

export type SharePermission = "viewer" | "editor";
export type Role = "owner" | SharePermission;

export interface DocumentSummary {
  id: string;
  title: string;
  preview: string;
  owner: User;
  role: Role;
  isShared: boolean;
  isStarred: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentDetail {
  id: string;
  title: string;
  content: JSONContent;
  revision: number;
  owner: User;
  collaborators: Collaborator[];
  role: Role;
  isStarred: boolean;
  updatedAt: string;
}

export interface Collaborator extends User {
  permission: SharePermission;
}
