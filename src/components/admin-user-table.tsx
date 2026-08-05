"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Profile, Role } from "@/lib/types";

export function AdminUserTable({
  profiles,
  currentUserId,
}: {
  profiles: Profile[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [savingId, setSavingId] = useState<string | null>(null);

  async function changeRole(profileId: string, role: Role) {
    setSavingId(profileId);
    const supabase = createClient();
    const { error } = await supabase.from("profiles").update({ role }).eq("id", profileId);
    setSavingId(null);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Role updated.");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-2">
      {profiles.map((profile) => (
        <div key={profile.id} className="flex items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2">
            <span>{profile.email}</span>
            <Badge variant={profile.role === "admin" ? "default" : "secondary"}>
              {profile.role}
            </Badge>
          </div>
          <Select
            value={profile.role}
            onValueChange={(v) => changeRole(profile.id, v as Role)}
            disabled={profile.id === currentUserId || savingId === profile.id}
          >
            <SelectTrigger size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="user">user</SelectItem>
              <SelectItem value="admin">admin</SelectItem>
            </SelectContent>
          </Select>
        </div>
      ))}
    </div>
  );
}
