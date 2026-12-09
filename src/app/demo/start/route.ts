import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isGuest } from "@/lib/demo/guest";
import { seedGuest, supabaseSeedDb } from "@/lib/demo/seed";
import type { DemoStartStatus } from "@/lib/demo/next-step";

type StartResult = { status: DemoStartStatus; message?: string };

/** Is anyone signed in on this browser? Used by /demo to check the login cookie stuck. */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return NextResponse.json({ signedIn: Boolean(user) });
}

/** Signs the visitor in as a guest (unless already signed in) and copies the sample boards. */
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user: current },
  } = await supabase.auth.getUser();

  if (current && !isGuest(current)) {
    return NextResponse.json<StartResult>({ status: "real-user" });
  }

  let user = current;
  if (!user) {
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error || !data.user) {
      console.error("demo sign-in failed", error);
      return NextResponse.json<StartResult>(
        { status: "error", message: "We couldn't start the demo right now." },
        { status: 503 }
      );
    }
    user = data.user;
  }

  try {
    await seedGuest(supabaseSeedDb(supabase), user.id);
  } catch (error) {
    console.error("demo seeding failed", error);
    return NextResponse.json<StartResult>(
      { status: "error", message: "We couldn't set up the sample boards." },
      { status: 500 }
    );
  }

  return NextResponse.json<StartResult>({ status: "ready" });
}
