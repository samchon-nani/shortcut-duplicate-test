import { expect, test } from "vitest";
import { guestsToDelete, isAuthorizedCron } from "@/lib/demo/cleanup";

test("cron needs the exact bearer secret", () => {
  expect(isAuthorizedCron("Bearer s3cret", "s3cret")).toBe(true);
  expect(isAuthorizedCron(null, "s3cret")).toBe(false);
  expect(isAuthorizedCron("Bearer wrong", "s3cret")).toBe(false);
  expect(isAuthorizedCron("s3cret", "s3cret")).toBe(false);
});

test("cron is refused when no secret is configured", () => {
  expect(isAuthorizedCron("Bearer ", "")).toBe(false);
  expect(isAuthorizedCron("Bearer undefined", undefined)).toBe(false);
  expect(isAuthorizedCron(null, undefined)).toBe(false);
});

test("only guests a day old or older are deleted", () => {
  const now = new Date("2026-12-10T12:00:00Z");
  const users = [
    { id: "real-old", is_anonymous: false, created_at: "2026-01-01T00:00:00Z" },
    { id: "real-unset", created_at: "2026-01-01T00:00:00Z" },
    { id: "guest-new", is_anonymous: true, created_at: "2026-12-10T00:00:00Z" },
    { id: "guest-exact", is_anonymous: true, created_at: "2026-12-09T12:00:00Z" },
    { id: "guest-old", is_anonymous: true, created_at: "2026-12-08T09:00:00Z" },
  ];
  expect(guestsToDelete(users, now)).toEqual(["guest-exact", "guest-old"]);
});
