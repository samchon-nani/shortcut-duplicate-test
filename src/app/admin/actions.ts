"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/auth";

export async function inviteUser(email: string) {
  const supabase = await createClient();
  const profile = await getCurrentProfile(supabase);

  if (profile?.role !== "admin") {
    return { error: "Only admins can invite users." };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl) {
    return { error: "NEXT_PUBLIC_SITE_URL is not configured." };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${siteUrl}/auth/set-password`,
  });

  if (error) {
    return { error: error.message };
  }

  return { error: null };
}
