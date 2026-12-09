const LOCAL_PORTFOLIO = "http://localhost:3100";

/**
 * Content-Security-Policy value saying which sites may show Card Log in a
 * frame. `origins` is a comma-separated list (PORTFOLIO_ORIGINS); in
 * production only plain https origins are kept.
 */
export function frameAncestors(env: string | undefined, origins: string | undefined): string {
  const allowed = (origins ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(isHttpsOrigin);
  if (env !== "production") allowed.push(LOCAL_PORTFOLIO);
  return ["frame-ancestors 'self'", ...allowed].join(" ");
}

function isHttpsOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.origin === value;
  } catch {
    return false;
  }
}
