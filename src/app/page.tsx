import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { CreateBoardForm } from "@/components/create-board-form";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import type { Board } from "@/lib/types";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: boards } = await supabase
    .from("boards")
    .select("*")
    .order("created_at", { ascending: true })
    .returns<Board[]>();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Your boards</h1>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <SignOutButton />
        </div>
      </header>

      <CreateBoardForm />

      <div className="flex flex-col gap-3">
        {boards?.length ? (
          boards.map((board) => (
            <Link key={board.id} href={`/boards/${board.id}`}>
              <Card className="transition-colors hover:bg-muted/50">
                <CardHeader>
                  <CardTitle>{board.name}</CardTitle>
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
