import * as jose from "jose";

function getSecret() {
  const secret =
    process.env.JWT_SECRET ??
    (process.env.NODE_ENV !== "production"
      ? "local-dev-jwt-secret-min-32-chars-long!!"
      : "");
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }
  return new TextEncoder().encode(secret);
}

export async function signToken(userId: string, email: string) {
  return new jose.SignJWT({ sub: userId, email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifyToken(token: string) {
  const { payload } = await jose.jwtVerify(token, getSecret());
  return payload as { sub: string; email: string };
}
