import { NextResponse } from "next/server";
import { LOGIN_ENABLED } from "@/lib/config";

const COOKIE_NAME = process.env.COOKIE_NAME || "pt_token";

export function proxy(request) {
  const { pathname } = request.nextUrl;
  if (!LOGIN_ENABLED) {
    return pathname === "/login"
      ? NextResponse.redirect(new URL("/dashboard", request.url))
      : NextResponse.next();
  }
  const hasAuth = Boolean(request.cookies.get(COOKIE_NAME)?.value);
  const protectedRoute =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/projects") ||
    pathname.startsWith("/today") ||
    pathname.startsWith("/users");

  if (!hasAuth && protectedRoute) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (hasAuth && pathname === "/login") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/projects/:path*",
    "/today/:path*",
    "/users/:path*",
    "/login",
  ],
};
