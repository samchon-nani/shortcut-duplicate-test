"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AccessRequest } from "@/lib/types";

export type PendingRequest = AccessRequest & {
  boards: { name: string } | null;
  profiles: { email: string } | null;
};

export function AccessRequestsPanel({ requests }: { requests: PendingRequest[] }) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function respond(id: string, status: "approved" | "denied") {
    setPendingId(id);
    const supabase = createClient();
    const { error } = await supabase.from("access_requests").update({ status }).eq("id", id);

    setPendingId(null);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(status === "approved" ? "Access granted." : "Request denied.");
    router.refresh();
  }

  if (requests.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Pending access requests</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {requests.map((req) => (
          <div key={req.id} className="flex items-center justify-between gap-3 text-sm">
            <span>
              <span className="font-medium">{req.profiles?.email ?? "Unknown user"}</span>{" "}
              wants access to <span className="font-medium">{req.boards?.name ?? "a board"}</span>
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={pendingId === req.id}
                onClick={() => respond(req.id, "denied")}
              >
                Deny
              </Button>
              <Button
                size="sm"
                disabled={pendingId === req.id}
                onClick={() => respond(req.id, "approved")}
              >
                Approve
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
