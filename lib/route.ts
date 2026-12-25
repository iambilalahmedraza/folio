import { ZodError } from "zod";
import { getDb, type Db } from "./db";
import { AppError } from "./errors";
import { getCurrentUser } from "./session";
import type { User } from "./types";

interface Context {
  request: Request;
  db: Db;
  user: User;
  /** The document id, on routes under /api/documents/[id]. */
  id: string;
}

/** Turns thrown errors into consistent JSON responses. */
export async function respond(run: () => Promise<unknown>): Promise<Response> {
  try {
    return Response.json((await run()) ?? { ok: true });
  } catch (error) {
    if (error instanceof AppError) {
      return Response.json({ error: error.message, ...error.details }, { status: error.status });
    }
    if (error instanceof ZodError) {
      return Response.json({ error: error.issues[0].message }, { status: 400 });
    }
    if (error instanceof SyntaxError) {
      return Response.json({ error: "The request was not valid JSON." }, { status: 400 });
    }
    console.error(error);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}

/** Wraps a route handler that requires a signed-in user. */
export function authed(handler: (context: Context) => Promise<unknown>) {
  return (request: Request, { params }: { params: Promise<{ id?: string }> }) =>
    respond(async () => {
      const user = await getCurrentUser();
      if (!user) throw new AppError(401, "Please sign in again.");
      return handler({ request, db: await getDb(), user, id: (await params).id ?? "" });
    });
}
