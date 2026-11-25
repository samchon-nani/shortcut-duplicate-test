"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Board, Profile } from "@/lib/types";

export function AdminBoardMembers({
  board,
  ownerEmail,
  members,
  allUsers,
}: {
  board: Board;
  ownerEmail: string;
  members: { user_id: string; email: string }[];
  allUsers: Profile[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(false);

  const memberIds = new Set(members.map((m) => m.user_id));
  const candidates = allUsers.filter(
    (u) => u.id !== board.user_id && !memberIds.has(u.id)
  );

  async function addMember() {
    if (!selected) return;
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("board_members")
      .insert({ board_id: board.id, user_id: selected });
    setLoading(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    setSelected("");
    toast.success("Member added.");
    router.refresh();
  }

  async function removeMember(userId: string) {
    const supabase = createClient();
    const { error } = await supabase
      .from("board_members")
      .delete()
      .eq("board_id", board.id)
      .eq("user_id", userId);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Member removed.");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{board.name}</CardTitle>
        <p className="text-sm text-muted-foreground">Owner: {ownerEmail}</p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {members.length === 0 ? (
          <p className="text-sm text-muted-foreground">No additional members.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {members.map((m) => (
              <div key={m.user_id} className="flex items-center justify-between text-sm">
                <span>{m.email}</span>
                <Button size="sm" variant="outline" onClick={() => removeMember(m.user_id)}>
                  Remove
                </Button>
              </div>
            ))}
          </div>
        )}

        {candidates.length > 0 && (
          <div className="flex gap-2">
            <Select
              items={candidates.map((u) => ({ value: u.id, label: u.email }))}
              value={selected || null}
              onValueChange={(v) => setSelected(v ?? "")}
            >
              <SelectTrigger size="sm" className="w-full">
                <SelectValue placeholder="Add a user…" />
              </SelectTrigger>
              <SelectContent>
                {candidates.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" disabled={!selected || loading} onClick={addMember}>
              Add
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
