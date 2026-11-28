import "server-only";
import { headers } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";

/** The signed-in user's session, or null. Call from server components/actions. */
export async function getSession() {
  // Read the request first: during the build this pauses prerendering here,
  // before getAuth() opens a database connection the build machine can't make.
  const requestHeaders = await headers();
  // The session check uses the current time, so it always runs at request time.
  await connection();
  return getAuth().api.getSession({ headers: requestHeaders });
}

/** Like getSession, but sends signed-out visitors to the sign-in page (and back to `next` after). */
export async function requireSession(next?: string) {
  const session = await getSession();
  if (!session) redirect(next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in");
  return session;
}
