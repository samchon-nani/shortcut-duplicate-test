"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AccessRequest } from "@/lib/types";

export function RequestAccess({
  boardId,
  existingRequest,
}: {
  boardId: string;
  existingRequest: AccessRequest | null;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function requestAccess() {
    setLoading(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      toast.error("You must be signed in.");
      setLoading(false);
      return;
    }

    const { error } = await supabase.from("access_requests").upsert(
      { board_id: boardId, requester_id: user.id, status: "pending" },
      { onConflict: "board_id,requester_id" }
    );

    setLoading(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Access requested.");
    router.refresh();
  }

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>You don&apos;t have access to this board</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {existingRequest?.status === "pending" ? (
            <p className="text-sm text-muted-foreground">
              Request sent — waiting for the board owner to approve it.
            </p>
          ) : (
            <>
              {existingRequest?.status === "denied" && (
                <p className="text-sm text-destructive">Your last request was denied.</p>
              )}
              <Button onClick={requestAccess} disabled={loading}>
                {loading
                  ? "Requesting…"
                  : existingRequest?.status === "denied"
                    ? "Request again"
                    : "Request access"}
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
