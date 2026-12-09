# Guest demo for Card Log: design

Date: 2026-12-09. Status: waiting for Anthony's approval.

## Why

Anthony's portfolio site has a Card Log page that says "Guest demo coming soon." People reading his resume (recruiters, hiring managers) should be able to click one button, land in Card Log, open a board from the boards list, and really use it: drag cards, open them, add notes, make boards. Today accounts are invite-only, so they can't.

## Goals

- One click from the portfolio to a working, logged-in Card Log with sample boards and cards.
- No email or password for the visitor.
- Each visitor gets a private copy. Nothing one visitor does can be seen by another visitor or by Anthony's real users.
- The sample content looks like real work, so the app shows well.
- Guest accounts and their data clean themselves up.

## Non-goals

- No change to how invited users and admins work.
- No new "folders" feature. Boards are the folders.
- No sign-up for guests, and no way to turn a guest into a real account.

## Anti-goals (would count as failure even if it works)

- A guest sees the names of Anthony's real boards, or can ask for access to them.
- Guest boards show up in Anthony's or other real users' board lists.
- A guest can reach the Admin page, invite people, or change anyone's role.
- The demo fails silently, so a recruiter sees an empty or broken page.

## Constraints

- Claude does not touch the database or `.env` files. Any database change ships as a new migration file that Anthony runs himself in the Supabase SQL editor. Supabase dashboard settings are changed by Anthony.
- The live site is on Vercel with Supabase (Next.js 16, React, TypeScript).
- Today every signed-in user can see every board (`boards_select_all_authenticated` in `0003`). This must change for guests.

## Approaches considered

- **A. One-click private sandbox (chosen).** Supabase anonymous sign-in. Each guest gets a fresh copy of sample boards that only they can see. Chosen because it is one click for a busy reader, and nothing a stranger does can reach anyone else.
- B. One shared demo account with a nightly reset. Less work, but visitors see each other's changes (junk or rude text could sit there until the reset), and the password would have to be locked.
- C. View-only demo. Simplest and safe, but visitors cannot drag or edit, which is the point of the app.

## Design

### Entry point

- New route `/demo` on the Card Log site. The portfolio's "Try the demo" button links there.
- `/demo` shows a short "Setting up your demo…" screen, signs the visitor in anonymously, creates their sample boards, then sends them to the boards list.
- If the visitor is already a guest with boards, `/demo` just sends them to the boards list (no second copy).
- If sign-in or setup fails, show a clear message with a "Try again" button and a link back to the portfolio. No blank page.

### Running inside the portfolio window

The portfolio (`~/Documents/desktop-portfolio`, `src/content/projects.ts`) shows projects with `mode: 'live'` in a frame inside a desktop-style window. Card Log is `walkthrough` today; it switches to `live` with `url` set to `/demo`.

- A login inside a frame from another site needs cookies marked `SameSite=None; Secure; Partitioned`. Supabase's default (`Lax`) cookies are not sent inside a cross-site frame, so the demo would loop back to the login page. Card Log sets these cookie options on all three Supabase clients (server, browser, proxy), only in production (localhost has no HTTPS).
- Card Log must allow being framed by the portfolio's address (`Content-Security-Policy: frame-ancestors 'self' <portfolio origins>`), and by nothing else.
- Some browsers (Safari in strict modes, browsers blocking all third-party cookies) may still refuse. So the `/demo` page, when it detects it is framed and sign-in did not stick, shows an "Open the demo in a new tab" button instead of failing. The portfolio window also keeps an "Open in new tab" link.
- Portfolio address: still needed from Anthony (it is not deployed yet). Until then, frame-ancestors allows `http://localhost:3100` only in development.

### What guests see and can do

- The boards list shows only their own boards.
- A small banner at the top of every page: "You're in a guest demo. Your changes are private and are cleared after a day." It includes a link back to the portfolio.
- They can create, rename and delete boards; add, edit, drag and delete cards; add notes. Activity logs work as usual.
- Hidden for guests: Admin link, the request-access badge and button, the invite form. Sign out stays (it ends the demo).
- Server actions that change roles, invites or access requests refuse guests, even if the UI is bypassed.

### Keeping guests and real users apart (new migration `0004`)

- A guest is a user whose login token says `is_anonymous = true`.
- Boards: a guest can see only boards they own. Real users (including admins) do not see boards owned by guests.
- Access requests: guests cannot create them.
- Board members: guests cannot be added and cannot add.
- Profiles: a guest gets a profile row with role `user` like anyone else, so existing code keeps working. (Whether to mark guests in `profiles` or rely on the token is left to the builder.)
- Cards, notes and activity already follow board access, so they follow the board rules above.

### Sample content

Defined in code (a TypeScript file), copied into each guest's account at setup. Proposed boards (Claude's call, easy to change):

1. **Start here.** A few cards that teach the app: "Drag me to In Progress," "Open me to see notes and history," "Try the keyboard: focus a card, press Space, use the arrows," "Switch to dark mode," "Make your own board."
2. **Client website launch.** About 10 cards spread across all four columns, with client names, descriptions, a couple of notes each, so it looks like a real agency project.
3. **Mobile app bug fixes.** About 6 cards, mostly Backlog and In Progress, with short bug-style descriptions.

No real client names. Fictional company names only.

### Cleanup

- A daily Vercel cron job calls a protected route that deletes guest users older than 24 hours, using the server key (already set on Vercel). Their boards, cards and notes must be removed with them (by cascade or explicitly; the builder checks which).
- The route rejects any caller without the cron secret. Anthony adds the secret to Vercel himself.

### Abuse limits

- Rely on Supabase's built-in rate limit for anonymous sign-ins (per IP). Anthony can lower it in the dashboard if needed.
- Cap boards per guest (for example 10) and cards per board (for example 100) on the server.

### Steps Anthony does himself

1. In Supabase: Authentication > Sign In / Providers, turn on "Allow anonymous sign-ins."
2. Run the new `0004` migration in the Supabase SQL editor.
3. Add the cron secret to Vercel's settings.
4. Point the portfolio's "Try the demo" button at `https://shortcut-duplicate-test.vercel.app/demo` and change "Guest demo coming soon" text.

## Testing

- Lint and build pass.
- Locally, with a test Supabase project or the existing fake one: guest sign-in, sample boards appear, guest sees only own boards, real user doesn't see guest boards, admin pages are blocked for guests, cleanup deletes an old guest and their data.
- After deploy, Anthony clicks through the demo on the live site in a private window.

## Left to the builder

- Exact SQL for the policies and how to read `is_anonymous` in them.
- Whether setup runs in a server action or route handler.
- Banner styling (match the existing UI).
- Exact sample card text.
