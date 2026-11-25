import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { CreateBoardForm } from "@/components/create-board-form";
import { AccessRequestsPanel, type PendingRequest } from "@/components/access-requests-panel";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import type { AccessRequest, Board } from "@/lib/types";

export default async function HomePage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile(supabase);

  const { data: boards } = await supabase
    .from("boards")
    .select("*")
    .order("created_at", { ascending: true })
    .returns<Board[]>();

  const { data: memberships } = await supabase
    .from("board_members")
    .select("board_id")
    .eq("user_id", profile?.id ?? "")
    .returns<{ board_id: string }[]>();
  const memberBoardIds = new Set((memberships ?? []).map((m) => m.board_id));

  const { data: pendingRequestsRaw } = await supabase
    .from("access_requests")
    .select("*, boards(name, user_id), profiles(email)")
    .eq("status", "pending")
    .returns<
      (AccessRequest & { boards: { name: string; user_id: string } | null; profiles: { email: string } | null })[]
    >();
  const pendingRequests: PendingRequest[] = (pendingRequestsRaw ?? []).filter(
    (r) => profile?.role === "admin" || r.boards?.user_id === profile?.id
  );

  function hasAccess(board: Board) {
    return profile?.role === "admin" || board.user_id === profile?.id || memberBoardIds.has(board.id);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Boards</h1>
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

      <CreateBoardForm />

      {pendingRequests.length > 0 && <AccessRequestsPanel requests={pendingRequests} />}

      <div className="flex flex-col gap-3">
        {boards?.length ? (
          boards.map((board) => (
            <Link key={board.id} href={`/boards/${board.id}`}>
              <Card className="transition-colors hover:bg-muted/50">
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <CardTitle>{board.name}</CardTitle>
                  {!hasAccess(board) && <Badge variant="outline">Request access</Badge>}
                </CardHeader>
              </Card>
            </Link>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            No boards yet — create one above to get started.
          </p>
        )}
      </div>
    </div>
  );
}
