import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Sends visitors on the old Cloud Run address (*.run.app) to the main address
 * in BETTER_AUTH_URL (https://pytrek.org), keeping the path and query.
 * Sign-in only works on one address, so the old one should never serve pages.
 * Does nothing while BETTER_AUTH_URL is itself the run.app address, and never
 * touches localhost.
 */
export function proxy(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  if (!host.endsWith(".run.app")) return NextResponse.next();

  let main: URL;
  try {
    main = new URL(process.env.BETTER_AUTH_URL ?? "");
  } catch {
    return NextResponse.next();
  }
  if (main.host === host) return NextResponse.next();

  const target = new URL(request.nextUrl.pathname + request.nextUrl.search, main.origin);
  // 308 = permanent and keeps the method, so a form POST stays a POST.
  return NextResponse.redirect(target, 308);
}
