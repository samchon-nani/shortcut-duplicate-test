import { expect, test } from "vitest";
import { nextStepAfterSignIn } from "@/lib/demo/next-step";

test("ready and signed in goes to the boards", () => {
  expect(nextStepAfterSignIn({ status: "ready", framed: false, sessionVisible: true })).toBe("go-home");
  expect(nextStepAfterSignIn({ status: "ready", framed: true, sessionVisible: true })).toBe("go-home");
});

test("framed and the login did not stick offers a new tab", () => {
  expect(nextStepAfterSignIn({ status: "ready", framed: true, sessionVisible: false })).toBe("open-new-tab");
});

test("not framed and the login did not stick is an error", () => {
  expect(nextStepAfterSignIn({ status: "ready", framed: false, sessionVisible: false })).toBe("show-error");
});

test("a real user goes to their boards", () => {
  expect(nextStepAfterSignIn({ status: "real-user", framed: false, sessionVisible: true })).toBe("go-home");
});

test("an error shows the error", () => {
  expect(nextStepAfterSignIn({ status: "error", framed: true, sessionVisible: false })).toBe("show-error");
});
