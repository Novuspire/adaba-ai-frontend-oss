import { type NextRequest, NextResponse } from "next/server";

import { AUTH_COOKIE_NAMES, LOGIN_PATH } from "@/lib/auth/constants";

export function proxy(request: NextRequest) {
  const hasAccessToken = request.cookies.has(AUTH_COOKIE_NAMES.accessToken);
  const hasRefreshToken = request.cookies.has(AUTH_COOKIE_NAMES.refreshToken);

  if (!hasAccessToken && !hasRefreshToken) {
    const loginPath = request.nextUrl.pathname.startsWith("/organisation/")
      ? "/login/organisation"
      : request.nextUrl.pathname === "/legal" || request.nextUrl.pathname.startsWith("/legal/")
        ? "/login/lawyer"
        : LOGIN_PATH;
    const loginUrl = new URL(loginPath, request.url);
    loginUrl.searchParams.set(
      "redirectTo",
      `${request.nextUrl.pathname}${request.nextUrl.search}`,
    );

    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/survivor/:path*",
    "/legal/:path*",
    "/organisation/:path*",
  ],
};
