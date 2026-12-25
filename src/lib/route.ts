import "server-only";
import { ZodError } from "zod";
import type { User } from "@/types/user";
import { getCurrentUser } from "./auth/session";
import { AppError } from "./errors";

// Responses depend on the selected account, so nothing may be cached.
const headers = { "Cache-Control": "private, no-store" };

const fail = (status: number, message: string, details = {}) =>
  Response.json({ error: { message, ...details } }, { status, headers });

/** Success is always { data }, failure is always { error: { message } }. */
export async function respond(run: () => Promise<unknown>, status = 200): Promise<Response> {
  try {
    return Response.json({ data: (await run()) ?? null }, { status, headers });
  } catch (error) {
    if (error instanceof AppError) return fail(error.status, error.message, error.details);
    if (error instanceof ZodError) return fail(400, error.issues[0].message);
    if (error instanceof SyntaxError) return fail(400, "The request was not valid JSON.");
    console.error(error);
    return fail(500, "Something went wrong on our side. Please try again.");
  }
}

type Params = { id: string; userId: string };

/** Wraps a handler that acts as the current demo user. */
export function withUser(
  handler: (context: { request: Request; user: User; params: Params }) => Promise<unknown>,
  status = 200,
) {
  return (request: Request, context: { params: Promise<unknown> }) =>
    respond(
      async () =>
        handler({ request, user: await getCurrentUser(), params: (await context.params) as Params }),
      status,
    );
}
