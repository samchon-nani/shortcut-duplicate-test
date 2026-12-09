export type DemoStartStatus = "ready" | "real-user" | "error";

/**
 * What the /demo page does after asking the server to start a demo.
 * `framed` = running inside another site's window; `sessionVisible` = the
 * login cookie came back on a follow-up request (some browsers block it in frames).
 */
export function nextStepAfterSignIn(r: {
  status: DemoStartStatus | string;
  framed: boolean;
  sessionVisible: boolean;
}): "go-home" | "open-new-tab" | "show-error" {
  if (r.status === "real-user") return "go-home";
  if (r.status !== "ready") return "show-error";
  if (r.sessionVisible) return "go-home";
  return r.framed ? "open-new-tab" : "show-error";
}
