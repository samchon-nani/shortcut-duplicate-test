import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { guestsToDelete, isAuthorizedCron } from "@/lib/demo/cleanup";

const PER_PAGE = 1000;

/**
 * Daily (see vercel.json): deletes guest demo accounts older than a day.
 * Their boards, cards, notes and activity go with them (on delete cascade).
 */
export async function GET(request: Request) {
  if (!isAuthorizedCron(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();

  // Collect everything first so deleting doesn't shift the pages being read.
  const users: { id: string; is_anonymous?: boolean; created_at: string }[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: PER_PAGE });
    if (error) {
      console.error("guest cleanup: listing users failed", error);
      return NextResponse.json({ error: "Listing users failed" }, { status: 500 });
    }
    users.push(...data.users);
    if (data.users.length < PER_PAGE) break;
  }

  let deleted = 0;
  for (const id of guestsToDelete(users, new Date())) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) console.error("guest cleanup: delete failed", id, error);
    else deleted++;
  }

  return NextResponse.json({ deleted });
}
