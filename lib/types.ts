import type { JSONContent } from "@tiptap/core";

export type ShareRole = "viewer" | "editor";
export type Role = "owner" | ShareRole;

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface DocumentSummary {
  id: string;
  title: string;
  role: Role;
  ownerName: string;
  shareCount: number;
  updatedAt: string;
}

export interface DocumentDetail {
  id: string;
  title: string;
  content: JSONContent;
  version: number;
  role: Role;
  ownerName: string;
}

export interface Collaborator extends User {
  role: ShareRole;
}
