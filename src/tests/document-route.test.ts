import { beforeEach, expect, it, vi } from "vitest";
import { EMPTY_DOC } from "@/lib/content";

const ME = "33333333-3333-4333-8333-333333333333";
const OWNER = "11111111-1111-4111-8111-111111111111";
const ID = "a0000000-0000-4000-8000-000000000001";

const state = vi.hoisted(() => ({ shares: [] as { permission: string }[], update: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/session", () => ({ getCurrentUser: async () => ({ id: ME }) }));

// Only the database is faked: routing, validation and authorization are real.
vi.mock("@/lib/supabase/server", () => ({
  getSupabase: () => ({
    from: () => {
      const query = {
        select: () => query,
        eq: () => query,
        update: (values: unknown) => {
          state.update(values);
          return {
            eq: () => ({
              eq: () => ({
                select: () => ({
                  maybeSingle: async () => ({ data: { revision: 2, updated_at: "now" }, error: null }),
                }),
              }),
            }),
          };
        },
        maybeSingle: async () => ({ data: { owner_id: OWNER, document_shares: state.shares }, error: null }),
      };
      return query;
    },
  }),
}));

const { PATCH } = await import("@/app/api/documents/[id]/route");

const patch = (body: unknown) =>
  PATCH(new Request("http://test", { method: "PATCH", body: JSON.stringify(body) }), {
    params: Promise.resolve({ id: ID }),
  });

beforeEach(() => state.update.mockClear());

it("rejects a viewer's direct PATCH without writing", async () => {
  state.shares = [{ permission: "viewer" }];
  expect((await patch({ content: EMPTY_DOC, revision: 1 })).status).toBe(403);
  expect((await patch({ title: "Mine now" })).status).toBe(403);
  expect(state.update).not.toHaveBeenCalled();
});

it("lets an editor save content but not smuggle in a title", async () => {
  state.shares = [{ permission: "editor" }];
  expect((await patch({ content: EMPTY_DOC, revision: 1, title: "x" })).status).toBe(403);
  expect(state.update).not.toHaveBeenCalled();
  expect((await patch({ content: EMPTY_DOC, revision: 1 })).status).toBe(200);
  expect(state.update).toHaveBeenCalledOnce();
});

it("returns 404 once access is revoked", async () => {
  state.shares = [];
  expect((await patch({ content: EMPTY_DOC, revision: 1 })).status).toBe(404);
  expect(state.update).not.toHaveBeenCalled();
});
