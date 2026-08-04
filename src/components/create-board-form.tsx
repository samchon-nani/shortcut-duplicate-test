"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export function CreateBoardForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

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

    const { error } = await supabase
      .from("boards")
      .insert({ name: trimmed, user_id: user.id });

    setLoading(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    setName("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <Input
        placeholder="New board name (e.g. Client Work, Growth)"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <Button type="submit" disabled={loading || !name.trim()}>
        Create board
      </Button>
    </form>
  );
}
