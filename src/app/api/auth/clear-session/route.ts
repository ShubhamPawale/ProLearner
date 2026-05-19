import { NextResponse } from "next/server";
import { AUTH_COOKIE, REFRESH_COOKIE, authCookieBase } from "@/lib/auth-cookie";

/** Clears auth cookies and sends the browser to login (e.g. after db:seed). */
export async function GET(req: Request) {
  const cleared = { ...authCookieBase(), maxAge: 0 };
  const login = new URL("/login", req.url);
  login.searchParams.set("reason", "session_expired");
  const res = NextResponse.redirect(login);
  res.cookies.set(AUTH_COOKIE, "", cleared);
  res.cookies.set(REFRESH_COOKIE, "", cleared);
  return res;
}
