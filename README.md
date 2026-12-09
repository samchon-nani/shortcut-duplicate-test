# Card Log

A Kanban board for tracking work, inspired by tools like Shortcut. Teams share boards, drag cards between columns, and keep notes on each card. This is a personal learning project and is not affiliated with Shortcut.

**Built with:** Next.js, React, TypeScript, Tailwind CSS, Supabase, dnd-kit

**Live site:** https://shortcut-duplicate-test.vercel.app (accounts are by invitation)

## Features

- Boards with four columns: Icebox, Backlog, In Progress and Done
- Drag cards with a mouse, by touch (hold briefly), or with the keyboard
- Card details, notes and an activity log
- Invite-only accounts, with user and admin roles
- People can ask for access to a board; the owner or an admin approves or denies it
- Light and dark themes
- A one-click guest demo at `/demo`: each visitor gets private sample boards, cleared after a day

**Keyboard:** focus a card, press Enter to open it, or Space to pick it up. Use the arrow keys to move it, Space to drop it and Escape to cancel.

## Run it on your computer

You need Node.js 20.9 or newer and your own Supabase project.

1. Run `npm install`.
2. In the Supabase SQL editor, run the files in `supabase/migrations` in number order.
3. Create `.env.local` with the settings below. Never commit it.
4. Run `npm run dev` and open http://localhost:3000.

| Name | What it is |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project address |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The public (anon) key |
| `SUPABASE_SERVICE_ROLE_KEY` | Private server key. Never start its name with `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_SITE_URL` | This site's address, with no slash at the end. Used in invite emails |
| `CRON_SECRET` | Long random text. Vercel sends it to the daily guest cleanup; other callers are refused |
| `PORTFOLIO_ORIGINS` | Sites allowed to show Card Log in a window, comma-separated, for example `https://example.com` |
| `NEXT_PUBLIC_PORTFOLIO_URL` | Optional. The guest banner's "Back to portfolio" link |

Accounts are created by invitation. Add your first user in the Supabase dashboard and set that person's `role` in the `profiles` table to `admin`. Admins can then invite others from the Admin page.

## Deploy

1. Import the repository in Vercel.
2. Add the four settings above, using the live address for `NEXT_PUBLIC_SITE_URL`.
3. In Supabase, under Authentication > URL Configuration, set the Site URL to the live address and add `https://YOUR-SITE/auth/set-password` to the redirect addresses.
4. Deploy, then send yourself an invite to check that it works.

## Guest demo

`/demo` signs a visitor in with Supabase anonymous sign-in and copies the sample boards in `src/lib/demo/sample-data.ts` into their account. Guests see only their own boards, and nobody else sees theirs. A daily Vercel cron (`vercel.json`) deletes guests older than 24 hours.

To turn it on, in this order:

1. Run `supabase/migrations/0004_guest_demo.sql` in the Supabase SQL editor.
2. In Supabase, under Authentication > Sign In / Providers, turn on "Allow anonymous sign-ins".
3. Add `CRON_SECRET`, `PORTFOLIO_ORIGINS` and `NEXT_PUBLIC_PORTFOLIO_URL` in Vercel, then deploy.
4. Follow `docs/guest-demo-checks.md`.

## Check the code

    npm test
    npm run lint
    npm run build
