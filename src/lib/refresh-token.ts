import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

export const REFRESH_TOKEN_DAYS = 30;

export function hashRefreshToken(raw: string) {
  return createHash("sha256").update(raw, "utf8").digest("hex");
}

export async function issueRefreshToken(userId: string): Promise<string> {
  const raw = randomBytes(32).toString("base64url");
  const tokenHash = hashRefreshToken(raw);
  const expiresAt = new Date(
    Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
  );

  await prisma.$transaction([
    prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: { userId, tokenHash, expiresAt },
    }),
  ]);

  return raw;
}

export async function findValidRefreshToken(raw: string) {
  const tokenHash = hashRefreshToken(raw);
  return prisma.refreshToken.findFirst({
    where: {
      tokenHash,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    include: { user: true },
  });
}
