import { createClient } from "@/lib/supabase/server";
import { isGuest } from "@/lib/demo/guest";

/** Shown on every page while a visitor is using the guest demo. */
export async function GuestBanner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!isGuest(user)) return null;

  const portfolioUrl = process.env.NEXT_PUBLIC_PORTFOLIO_URL;

  return (
    <div role="status" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-b bg-muted px-4 py-2 text-center text-sm">
      <span>You&apos;re in a guest demo. Your changes are private and are cleared after a day.</span>
      {portfolioUrl && (
        <a href={portfolioUrl} target="_top" className="font-medium underline underline-offset-4">
          Back to portfolio
        </a>
      )}
    </div>
  );
}
