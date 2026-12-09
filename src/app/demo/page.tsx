"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { nextStepAfterSignIn } from "@/lib/demo/next-step";

type View = { kind: "loading" } | { kind: "new-tab" } | { kind: "error"; message: string };

export default function DemoPage() {
  const [view, setView] = useState<View>({ kind: "loading" });

  const start = useCallback(async () => {
    setView({ kind: "loading" });
    try {
      const res = await fetch("/demo/start", { method: "POST" });
      const result = (await res.json()) as { status: string; message?: string };

      let sessionVisible = false;
      if (result.status === "ready") {
        const check = await fetch("/demo/start", { cache: "no-store" });
        sessionVisible = ((await check.json()) as { signedIn: boolean }).signedIn;
      }

      const step = nextStepAfterSignIn({
        status: result.status,
        framed: window.self !== window.top,
        sessionVisible,
      });

      if (step === "go-home") window.location.replace("/");
      else if (step === "open-new-tab") setView({ kind: "new-tab" });
      else setView({ kind: "error", message: result.message ?? "Your browser didn't keep the demo login." });
    } catch {
      setView({ kind: "error", message: "We couldn't reach the server." });
    }
  }, []);

  useEffect(() => {
    // Kick off the demo as soon as the page loads; start() only sets state after awaiting the server.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void start();
  }, [start]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Card Log demo</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 text-sm">
          {view.kind === "loading" && <p aria-live="polite">Setting up your demo…</p>}

          {view.kind === "new-tab" && (
            <>
              <p>Your browser blocks logins inside this window. The demo works in its own tab.</p>
              <a href="/demo" target="_blank" rel="noopener" className={buttonVariants()}>
                Open the demo in a new tab
              </a>
            </>
          )}

          {view.kind === "error" && (
            <>
              <p role="alert">{view.message}</p>
              <Button onClick={() => void start()}>Try again</Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
