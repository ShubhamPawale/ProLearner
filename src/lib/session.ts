import { cookies } from "next/headers";
import { AUTH_COOKIE } from "./auth-cookie";
import { verifyToken } from "./jwt";

export function cookieName() {
  return AUTH_COOKIE;
}

export async function getSession() {
  const token = cookies().get(AUTH_COOKIE)?.value;
  if (!token) return null;
  try {
    const payload = await verifyToken(token);
    return { userId: payload.sub, email: payload.email };
  } catch {
    return null;
  }
}
