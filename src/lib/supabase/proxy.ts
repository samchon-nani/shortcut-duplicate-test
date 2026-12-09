import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseCookieOptions } from "@/lib/supabase/cookie-options";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: supabaseCookieOptions(process.env.NODE_ENV),
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Redirects must carry any session cookies Supabase just refreshed or cleared.
  function redirectTo(pathname: string) {
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    const response = NextResponse.redirect(url);
    supabaseResponse.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
    return response;
  }

  const isLoginRoute = request.nextUrl.pathname.startsWith("/login");
  // /auth covers the invite-link landing page: the very first request
  // arrives with no session cookie yet (the token lives in the URL and is
  // only processed client-side after the page loads), so it must be
  // reachable while signed out. Unlike /login, a signed-in user shouldn't
  // be bounced away from it either — they may still be mid-flow setting
  // their password.
  const isAuthCallbackRoute = request.nextUrl.pathname.startsWith("/auth");
  // /demo signs visitors in as guests, so it must be reachable signed out.
  const isDemoRoute = request.nextUrl.pathname.startsWith("/demo");
  // The cleanup job checks its own secret and has no login.
  const isCronRoute = request.nextUrl.pathname.startsWith("/api/cron/");

  if (!user && !isLoginRoute && !isAuthCallbackRoute && !isDemoRoute && !isCronRoute) {
    return redirectTo("/login");
  }

  if (user && isLoginRoute) {
    return redirectTo("/");
  }

  return supabaseResponse;
}
