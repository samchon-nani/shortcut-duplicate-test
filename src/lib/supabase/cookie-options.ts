/**
 * Login cookie settings. In production the cookies are marked so browsers
 * still send them when Card Log runs inside the portfolio's window (a frame
 * on another site). Local development has no https, so it keeps the defaults.
 */
export function supabaseCookieOptions(
  env: string | undefined
): { sameSite: "none" | "lax"; secure: boolean; partitioned?: boolean } {
  if (env === "production") {
    return { sameSite: "none", secure: true, partitioned: true };
  }
  return { sameSite: "lax", secure: false };
}
