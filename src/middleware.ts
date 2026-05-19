import { AUTH_COOKIE, REFRESH_COOKIE } from "@/lib/auth-cookie";
import * as jose from "jose";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

function secretKey() {
  const raw =
    process.env.JWT_SECRET ??
    (process.env.NODE_ENV !== "production"
      ? "local-dev-jwt-secret-min-32-chars-long!!"
      : "");
  return new TextEncoder().encode(raw);
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(AUTH_COOKIE)?.value;

  const isAuthRoute = pathname === "/login" || pathname === "/register";
  const isProtectedRoute =
    pathname.startsWith("/subjects") ||
    pathname.startsWith("/learn") ||
    pathname.startsWith("/profile") ||
    pathname.startsWith("/certificate") ||
    pathname.startsWith("/quiz");

  if (isAuthRoute) {
    if (token) {
      try {
        await jose.jwtVerify(token, secretKey());
        return NextResponse.redirect(new URL("/subjects", req.url));
      } catch {
        const res = NextResponse.next();
        res.cookies.set(AUTH_COOKIE, "", { maxAge: 0, path: "/" });
        res.cookies.set(REFRESH_COOKIE, "", { maxAge: 0, path: "/" });
        return res;
      }
    }
    return NextResponse.next();
  }

  if (isProtectedRoute) {
    if (!token) {
      const login = new URL("/login", req.url);
      login.searchParams.set("from", pathname);
      return NextResponse.redirect(login);
    }
    try {
      await jose.jwtVerify(token, secretKey());
      return NextResponse.next();
    } catch {
      const res = NextResponse.redirect(new URL("/login", req.url));
      res.cookies.set(AUTH_COOKIE, "", { maxAge: 0, path: "/" });
      res.cookies.set(REFRESH_COOKIE, "", { maxAge: 0, path: "/" });
      return res;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/register",
    "/subjects",
    "/subjects/:path*",
    "/learn/:path*",
    "/profile/:path*",
    "/certificate",
    "/certificate/:path*",
    "/quiz",
    "/quiz/:path*",
  ],
};
