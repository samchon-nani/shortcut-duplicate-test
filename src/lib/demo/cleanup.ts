import { timingSafeEqual } from "node:crypto";
import { GUEST_LIMITS } from "@/lib/demo/sample-data";

/** True only when the request carries `Bearer <CRON_SECRET>` and a secret is configured. */
export function isAuthorizedCron(header: string | null, secret: string | undefined): boolean {
  if (!secret || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Ids of guest users created at least GUEST_LIMITS.maxAgeHours ago. */
export function guestsToDelete(
  users: { id: string; is_anonymous?: boolean; created_at: string }[],
  now: Date
): string[] {
  const cutoff = now.getTime() - GUEST_LIMITS.maxAgeHours * 60 * 60 * 1000;
  return users
    .filter((u) => u.is_anonymous === true && new Date(u.created_at).getTime() <= cutoff)
    .map((u) => u.id);
}
