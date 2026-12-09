/** A guest is a visitor signed in through the one-click demo (Supabase anonymous sign-in). */
export function isGuest(user: { is_anonymous?: boolean } | null): boolean {
  return user?.is_anonymous === true;
}
