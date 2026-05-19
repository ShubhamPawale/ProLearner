import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { AUTH_COOKIE, REFRESH_COOKIE, authCookieBase } from "@/lib/auth-cookie";
import { enrollUserInAllSubjects } from "@/lib/enrollments";
import { prisma } from "@/lib/prisma";
import { signToken } from "@/lib/jwt";
import { issueRefreshToken, REFRESH_TOKEN_DAYS } from "@/lib/refresh-token";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const ACCESS_MAX_AGE_SEC = 60 * 60 * 24 * 7;

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const { email, password } = parsed.data;

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    await enrollUserInAllSubjects(user.id);
    const rawRefresh = await issueRefreshToken(user.id);
    const token = await signToken(user.id, user.email);
    const refreshMaxAge = REFRESH_TOKEN_DAYS * 24 * 60 * 60;

    const res = NextResponse.json({
      user: { id: user.id, email: user.email, name: user.name },
    });
    res.cookies.set(AUTH_COOKIE, token, {
      ...authCookieBase(),
      maxAge: ACCESS_MAX_AGE_SEC,
    });
    res.cookies.set(REFRESH_COOKIE, rawRefresh, {
      ...authCookieBase(),
      maxAge: refreshMaxAge,
    });
    return res;
  } catch (e) {
    console.error("[auth/login]", e);
    return NextResponse.json(
      {
        error:
          "Cannot reach the database. Set DATABASE_URL in .env, start MySQL, then run npm run db:migrate and npm run db:seed.",
      },
      { status: 503 },
    );
  }
}
