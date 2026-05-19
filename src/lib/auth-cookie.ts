export const AUTH_COOKIE = "lms_token";
export const REFRESH_COOKIE = "lms_refresh";

export function authCookieBase() {
  return {
    httpOnly: true as const,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}
