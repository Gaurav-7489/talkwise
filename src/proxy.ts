import { NextResponse, type NextRequest } from "next/server";
import { getCredentials, getSessionSecret, SESSION_COOKIE } from "@/lib/auth/config";
import { verifyToken } from "@/lib/auth/token";

/** Pages anyone can open without signing in. */
const PUBLIC_PATHS = new Set(["/login", "/about", "/privacy", "/terms"]);

/**
 * Sign-in gate. Every page except the public ones needs a valid session cookie;
 * otherwise the visitor is sent to /login and returned to the page afterwards.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const user = await verifyToken(request.cookies.get(SESSION_COOKIE)?.value, getSessionSecret());
  const signedIn = user !== null && user === getCredentials().username;

  if (pathname === "/login") {
    return signedIn ? NextResponse.redirect(new URL("/dashboard", request.url)) : NextResponse.next();
  }
  if (PUBLIC_PATHS.has(pathname) || signedIn) return NextResponse.next();

  const url = new URL("/login", request.url);
  if (pathname !== "/" && pathname !== "/dashboard") url.searchParams.set("next", pathname + search);
  const res = NextResponse.redirect(url);
  // Drop an expired or invalid cookie so it is not sent again.
  if (request.cookies.has(SESSION_COOKIE)) res.cookies.delete(SESSION_COOKIE);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)"],
};
