import { expect, test } from "vitest";
import { isGuest } from "@/lib/demo/guest";

test("only users marked anonymous are guests", () => {
  expect(isGuest(null)).toBe(false);
  expect(isGuest({})).toBe(false);
  expect(isGuest({ is_anonymous: false })).toBe(false);
  expect(isGuest({ is_anonymous: true })).toBe(true);
});
