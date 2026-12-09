import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { InviteUserForm } from "@/components/invite-user-form";
import { AdminUserTable } from "@/components/admin-user-table";
import { AdminBoardMembers } from "@/components/admin-board-members";
import { buttonVariants } from "@/components/ui/button";
import type { Board, BoardMember, Profile } from "@/lib/types";

export default async function AdminPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile(supabase);

  if (!profile) redirect("/login");
  if (profile.role !== "admin") redirect("/");

  const [{ data: profiles }, { data: boards }, { data: memberRows }] = await Promise.all([
    // Guests (demo visitors) are left out of the Admin page.
    supabase.from("profiles").select("*").eq("is_guest", false).order("email").returns<Profile[]>(),
    supabase.from("boards").select("*").order("name").returns<Board[]>(),
    supabase
      .from("board_members")
      .select("board_id, user_id, created_at, profiles(email)")
      .returns<(BoardMember & { profiles: { email: string } | null })[]>(),
  ]);

  const emailById = new Map((profiles ?? []).map((p) => [p.id, p.email]));

  const membersByBoard = new Map<string, { user_id: string; email: string }[]>();
  for (const row of memberRows ?? []) {
    const list = membersByBoard.get(row.board_id) ?? [];
    list.push({ user_id: row.user_id, email: row.profiles?.email ?? emailById.get(row.user_id) ?? "Unknown" });
    membersByBoard.set(row.board_id, list);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            ← Boards
          </Link>
          <h1 className="text-xl font-semibold">Admin</h1>
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <SignOutButton />
        </div>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Invite a user</h2>
        <InviteUserForm />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Users</h2>
        <AdminUserTable profiles={profiles ?? []} currentUserId={profile.id} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Boards</h2>
        <div className="flex flex-col gap-3">
          {(boards ?? []).map((board) => (
            <AdminBoardMembers
              key={board.id}
              board={board}
              ownerEmail={emailById.get(board.user_id) ?? "Unknown"}
              members={membersByBoard.get(board.id) ?? []}
              allUsers={profiles ?? []}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
