import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AUTH_COOKIE, REFRESH_COOKIE, authCookieBase } from "@/lib/auth-cookie";
import { signToken } from "@/lib/jwt";
import {
  findValidRefreshToken,
  issueRefreshToken,
  REFRESH_TOKEN_DAYS,
} from "@/lib/refresh-token";

const ACCESS_MAX_AGE_SEC = 60 * 60 * 24 * 7;

export async function POST() {
  const raw = cookies().get(REFRESH_COOKIE)?.value;
  if (!raw) {
    return NextResponse.json({ error: "No refresh token" }, { status: 401 });
  }

  const row = await findValidRefreshToken(raw);
  if (!row?.user) {
    return NextResponse.json({ error: "Invalid refresh token" }, { status: 401 });
  }

  const newRaw = await issueRefreshToken(row.userId);
  const access = await signToken(row.user.id, row.user.email);
  const refreshMaxAge = REFRESH_TOKEN_DAYS * 24 * 60 * 60;

  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, access, {
    ...authCookieBase(),
    maxAge: ACCESS_MAX_AGE_SEC,
  });
  res.cookies.set(REFRESH_COOKIE, newRaw, {
    ...authCookieBase(),
    maxAge: refreshMaxAge,
  });
  return res;
}
