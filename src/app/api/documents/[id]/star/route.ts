import { setStar } from "@/lib/documents";
import { withUser } from "@/lib/route";

export const PUT = withUser(({ user, params }) => setStar(user.id, params.id, true));

export const DELETE = withUser(({ user, params }) => setStar(user.id, params.id, false));
