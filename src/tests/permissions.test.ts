import { describe, expect, it } from "vitest";
import { authorize, can, resolveRole } from "@/lib/permissions";

const role = (permission?: "viewer" | "editor") => resolveRole("me", "someone-else", permission);

describe("permissions", () => {
  it("gives the owner every action", () => {
    const owner = resolveRole("me", "me", null);
    for (const action of ["view", "edit", "rename", "share", "delete"] as const) {
      expect(can(owner, action)).toBe(true);
    }
  });

  it("lets an editor edit content but not rename, share or delete", () => {
    expect(can(role("editor"), "edit")).toBe(true);
    for (const action of ["rename", "share", "delete"] as const) {
      expect(() => authorize(role("editor"), action)).toThrow(expect.objectContaining({ status: 403 }));
    }
  });

  it("lets a viewer only view", () => {
    expect(can(role("viewer"), "view")).toBe(true);
    for (const action of ["edit", "rename", "share", "delete"] as const) {
      expect(() => authorize(role("viewer"), action)).toThrow(expect.objectContaining({ status: 403 }));
    }
  });

  it("hides the document from anyone without a share", () => {
    expect(() => authorize(role(), "view")).toThrow(expect.objectContaining({ status: 404 }));
  });
});
