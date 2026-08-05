import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// Service-role client — full RLS bypass. Only ever import this from
// server-only code (server actions, route handlers), never a client
// component, and never log or return the key/session to the browser.
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
