import { NextResponse } from "next/server";
import { AUTH_COOKIE, REFRESH_COOKIE, authCookieBase } from "@/lib/auth-cookie";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function POST() {
  const session = await getSession();
  if (session) {
    await prisma.refreshToken.deleteMany({ where: { userId: session.userId } });
  }

  const cleared = { ...authCookieBase(), maxAge: 0 };
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, "", cleared);
  res.cookies.set(REFRESH_COOKIE, "", cleared);
  return res;
}
