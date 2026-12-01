import { NextResponse } from "next/server";
import { LOGIN_ENABLED } from "@/lib/config";

const COOKIE_NAME = process.env.COOKIE_NAME || "pt_token";

export function proxy(request) {
  const { pathname } = request.nextUrl;
  if (!LOGIN_ENABLED) {
    return pathname === "/login" || pathname === "/change-password"
      ? NextResponse.redirect(new URL("/dashboard", request.url))
      : NextResponse.next();
  }
  const hasAuth = Boolean(request.cookies.get(COOKIE_NAME)?.value);
  // Every page except /login needs a session.
  if (!hasAuth && pathname !== "/login") {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (hasAuth && pathname === "/login") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return NextResponse.next();
}

// Skips the API (which checks sessions itself), Next internals and files.
export const config = {
  matcher: ["/((?!api/|_next/|.*\\.).*)"],
};
