import { expect, test } from "vitest";
import { frameAncestors } from "@/lib/frame-ancestors";

test("production allows only the listed https portfolio origins", () => {
  expect(frameAncestors("production", "https://a.dev, https://b.dev")).toBe("frame-ancestors 'self' https://a.dev https://b.dev");
});

test("production with no origins allows only Card Log itself", () => {
  expect(frameAncestors("production", undefined)).toBe("frame-ancestors 'self'");
  expect(frameAncestors("production", "")).toBe("frame-ancestors 'self'");
});

test("production drops anything that is not a plain https origin", () => {
  expect(frameAncestors("production", "javascript:x, http://plain.dev, https://ok.dev, https://ok.dev/path, *")).toBe(
    "frame-ancestors 'self' https://ok.dev"
  );
});

test("development also allows the local portfolio", () => {
  expect(frameAncestors("development", undefined)).toBe("frame-ancestors 'self' http://localhost:3100");
});
