"use client";

import { useState } from "react";
import { toast } from "sonner";
import { inviteUser } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function InviteUserForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;

    setLoading(true);
    const { error } = await inviteUser(trimmed);
    setLoading(false);

    if (error) {
      toast.error(error);
      return;
    }

    toast.success(`Invite sent to ${trimmed}.`);
    setEmail("");
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <Input
        type="email"
        placeholder="teammate@company.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Button type="submit" disabled={loading || !email.trim()}>
        {loading ? "Inviting…" : "Invite"}
      </Button>
    </form>
  );
}
