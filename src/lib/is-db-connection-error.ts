import { Prisma } from "@prisma/client";

/** True when Prisma cannot reach MySQL or credentials are rejected. */
export function isDbConnectionError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientInitializationError) {
    return true;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return error.code === "P1000" || error.code === "P1001";
  }
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return (
      msg.includes("authentication failed") ||
      msg.includes("can't reach database server") ||
      msg.includes("credentials") ||
      msg.includes("econnrefused")
    );
  }
  return false;
}
