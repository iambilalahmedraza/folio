import { z } from "zod";
import { getDb } from "@/lib/db";
import { findUser } from "@/lib/documents";
import { AppError } from "@/lib/errors";
import { respond } from "@/lib/route";
import { endSession, startSession } from "@/lib/session";

export function POST(request: Request) {
  return respond(async () => {
    const { userId } = z.object({ userId: z.string() }).parse(await request.json());
    const user = await findUser(await getDb(), userId);
    if (!user) throw new AppError(404, "Unknown user.");
    await startSession(user.id);
  });
}

export function DELETE() {
  return respond(endSession);
}
