import { expect, test } from "vitest";
import { supabaseCookieOptions } from "@/lib/supabase/cookie-options";

test("production cookies work inside another site's frame", () => {
  expect(supabaseCookieOptions("production")).toEqual({ sameSite: "none", secure: true, partitioned: true });
});

test("local development keeps normal cookies (no https)", () => {
  expect(supabaseCookieOptions("development")).toEqual({ sameSite: "lax", secure: false });
  expect(supabaseCookieOptions(undefined)).toEqual({ sameSite: "lax", secure: false });
});
