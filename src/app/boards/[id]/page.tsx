import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { KanbanBoard } from "@/components/kanban-board";
import { RequestAccess } from "@/components/request-access";
import { buttonVariants } from "@/components/ui/button";
import type { AccessRequest, Board, Card } from "@/lib/types";

export default async function BoardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const profile = await getCurrentProfile(supabase);

  const { data: board } = await supabase
    .from("boards")
    .select("*")
    .eq("id", id)
    .single<Board>();

  if (!board) notFound();

  const { data: canAccess } = await supabase.rpc("can_access_board", {
    p_board_id: id,
  });

  const header = (
    <header className="flex items-center justify-between border-b px-6 py-4">
      <div className="flex items-center gap-3">
        <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" })}>
          ← Boards
        </Link>
        <h1 className="text-lg font-semibold">{board.name}</h1>
      </div>
      <div className="flex items-center gap-1">
        {profile?.role === "admin" && (
          <Link href="/admin" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            Admin
          </Link>
        )}
        <ThemeToggle />
        <SignOutButton />
      </div>
    </header>
  );

  if (!canAccess) {
    const { data: existingRequest } = await supabase
      .from("access_requests")
      .select("*")
      .eq("board_id", id)
      .eq("requester_id", profile?.id ?? "")
      .maybeSingle<AccessRequest>();

    return (
      <div className="flex flex-1 flex-col">
        {header}
        <RequestAccess boardId={id} existingRequest={existingRequest ?? null} />
      </div>
    );
  }

  const { data: cards } = await supabase
    .from("cards")
    .select("*")
    .eq("board_id", id)
    .order("position", { ascending: true })
    .returns<Card[]>();

  return (
    <div className="flex flex-1 flex-col">
      {header}
      <KanbanBoard board={board} initialCards={cards ?? []} />
    </div>
  );
}
