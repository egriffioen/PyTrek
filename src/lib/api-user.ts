import "server-only";
import { getSession } from "./session";

/** The signed-in user's id for an API route, or a 401 response to return. */
export async function apiUser(): Promise<{ userId: string } | { response: Response }> {
  const session = await getSession().catch(() => null);
  if (!session) return { response: Response.json({ error: "Sign in first" }, { status: 401 }) };
  return { userId: session.user.id };
}

/** Parse a JSON body no bigger than `limit` bytes; null if it's missing, too big, or not JSON. */
export async function readJson(request: Request, limit = 64_000): Promise<unknown> {
  const text = await request.text().catch(() => "");
  if (!text || text.length > limit) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export const badRequest = (message = "Bad request") => Response.json({ error: message }, { status: 400 });
