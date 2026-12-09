# Guest Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One click from the portfolio gives a visitor a private, temporary Card Log account with sample boards they can freely use.

**Architecture:** `/demo` signs the visitor in with Supabase anonymous sign-in (server route), copies sample boards from a TypeScript file into their account, and redirects to `/`. A new migration keeps guests and real users apart by checking the token's `is_anonymous` claim. Production cookies become `SameSite=None; Secure; Partitioned` so the app works inside the portfolio's frame. A daily Vercel cron deletes guests older than 24 hours (existing `on delete cascade` removes their boards, cards, notes and activity).

**Tech Stack:** Next.js 16.4.6 (read `node_modules/next/dist/docs/` before writing route handlers, `proxy.ts` or `next.config.ts` headers), React 19, `@supabase/ssr` 0.12, Vitest (new, unit tests for pure logic only).

**Spec:** `docs/superpowers/specs/2026-12-09-guest-demo-design.md`

## Global Constraints

- Never read or edit `.env*` files. Never run database commands or connect to Supabase. SQL ships as `supabase/migrations/0004_guest_demo.sql`; Anthony runs it.
- New environment variable names: `CRON_SECRET` (server only), `PORTFOLIO_ORIGINS` (comma-separated, server only), `NEXT_PUBLIC_PORTFOLIO_URL` (banner link). Document them in the README table; Anthony sets them on Vercel.
- Guests: max 10 boards each, max 100 cards per board. Guests older than 24 hours are deleted.
- Banner copy: "You're in a guest demo. Your changes are private and are cleared after a day." plus a "Back to portfolio" link (URL from `NEXT_PUBLIC_PORTFOLIO_URL`; hide the link if unset).
- Sample content uses fictional company names only.
- Node runs through mise: prefix commands with `mise exec --`. Use `npm ci`; if lightningcss is missing, delete `.next` and retry.
- No git commits unless Anthony says so (his rule overrides the per-task commit steps; stage nothing, just leave changes in place).

## Review Focus

1. Guest opens `/demo` twice (refresh, back button): no second copy of sample boards. Covered by Task 4's "already seeded" test.
2. Real user (Anthony) visits `/demo` while logged in: must not be turned into a guest or get sample boards; redirect to `/`. Task 4 test.
3. Guest session expires or guest was deleted by cleanup, then visits `/`: proxy sends them to `/login`, which is a dead end for them. `/login` shows a "Try the demo" link. Task 5.
4. Framed sign-in silently fails (cookies blocked): `/demo` must show "Open the demo in a new tab", not loop. Task 4 test of `nextStepAfterSignIn`.
5. Cron route called without or with a wrong secret: 401, deletes nothing. Task 6 test.

---

### Task 1: Test runner, guest check and sample data

**Files:**
- Modify: `package.json` (add `vitest` dev dependency, script `"test": "vitest run"`)
- Create: `vitest.config.ts` (resolve `@/` to `src/`)
- Create: `src/lib/demo/guest.ts`
- Create: `src/lib/demo/sample-data.ts`
- Test: `src/lib/demo/guest.test.ts`, `src/lib/demo/sample-data.test.ts`

**Interfaces:**
- Produces: `isGuest(user: { is_anonymous?: boolean } | null): boolean`
- Produces: `type SampleCard = { title: string; description: string; client_name: string | null; status: CardStatus; notes: string[] }`, `type SampleBoard = { name: string; cards: SampleCard[] }`, `export const SAMPLE_BOARDS: SampleBoard[]`
- Produces: `GUEST_LIMITS = { boards: 10, cardsPerBoard: 100, maxAgeHours: 24 } as const`

- [ ] **Step 1: Write failing tests**

```ts
test("isGuest", () => {
  expect(isGuest(null)).toBe(false);
  expect(isGuest({})).toBe(false);
  expect(isGuest({ is_anonymous: false })).toBe(false);
  expect(isGuest({ is_anonymous: true })).toBe(true);
});
test("sample boards", () => {
  expect(SAMPLE_BOARDS.map((b) => b.name)).toEqual(["Start here", "Client website launch", "Mobile app bug fixes"]);
  const [start, site, mobile] = SAMPLE_BOARDS;
  expect(start.cards.length).toBeGreaterThanOrEqual(5);
  expect(site.cards.length).toBeGreaterThanOrEqual(8);
  expect(new Set(site.cards.map((c) => c.status))).toEqual(new Set(["icebox", "backlog", "in_progress", "done"]));
  expect(mobile.cards.length).toBeGreaterThanOrEqual(5);
  for (const b of SAMPLE_BOARDS) expect(b.cards.length).toBeLessThanOrEqual(GUEST_LIMITS.cardsPerBoard);
});
```

- [ ] **Step 2: Run `mise exec -- npm test`.** Expected: FAIL, modules not found.
- [ ] **Step 3: Implement.** "Start here" cards teach the app (drag to In Progress; open for notes and history; keyboard: focus, Space, arrows, Space; dark mode toggle; make your own board). "Client website launch": about 10 agency-style cards with fictional clients and 1–2 notes each. "Mobile app bug fixes": about 6 bug cards.
- [ ] **Step 4: Run `mise exec -- npm test`.** Expected: PASS.

### Task 2: Migration 0004 (guests kept apart, limits)

**Files:**
- Create: `supabase/migrations/0004_guest_demo.sql`

**Interfaces:**
- Produces SQL function `public.is_guest() returns boolean` = `coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)`.

- [ ] **Step 1: Write the migration.** Idempotent (`drop policy if exists` before each `create policy`):
  - `boards_select_all_authenticated` replaced by `boards_select`: `auth.uid() is not null and (user_id = auth.uid() or (not public.is_guest() and not exists (select 1 from auth.users u where u.id = boards.user_id and u.is_anonymous)))`. Use a `security definer` helper `public.is_guest_user(uid uuid)` for the `auth.users` lookup, like `is_admin()` in `0003`.
  - `boards_insert_own` replaced: owner check plus, for guests, fewer than 10 existing boards.
  - `cards_insert_access` replaced: existing check plus, for guests, fewer than 100 cards on that board.
  - `access_requests` insert policy: add `and not public.is_guest()`.
  - Comment block at top: what it does, and "run after 0003, before turning on anonymous sign-ins."
- [ ] **Step 2: Self-check** by reading `0001`–`0003` for every policy name replaced; each `drop policy if exists` names a real policy. No database run.
- [ ] **Step 3: Write `docs/guest-demo-checks.md`:** steps Anthony runs in the live app after migrating (guest sees only 3 sample boards; Anthony's list has no guest boards; guest can't open `/admin`; 11th board fails for guest).

### Task 3: Cookies and framing

**Files:**
- Create: `src/lib/supabase/cookie-options.ts`
- Create: `src/lib/frame-ancestors.ts`
- Modify: `src/lib/supabase/server.ts`, `client.ts`, `proxy.ts` (pass `cookieOptions`)
- Modify: `next.config.ts` (`headers()` adding `Content-Security-Policy: frame-ancestors …` on all routes)
- Test: `src/lib/supabase/cookie-options.test.ts`, `src/lib/frame-ancestors.test.ts`

**Interfaces:**
- Produces: `supabaseCookieOptions(env: string | undefined): { sameSite: "none" | "lax"; secure: boolean; partitioned?: boolean }`
- Produces: `frameAncestors(env: string | undefined, origins: string | undefined): string`

- [ ] **Step 1: Failing tests**

```ts
expect(supabaseCookieOptions("production")).toEqual({ sameSite: "none", secure: true, partitioned: true });
expect(supabaseCookieOptions("development")).toEqual({ sameSite: "lax", secure: false });
expect(frameAncestors("production", "https://a.dev, https://b.dev")).toBe("frame-ancestors 'self' https://a.dev https://b.dev");
expect(frameAncestors("production", undefined)).toBe("frame-ancestors 'self'");
expect(frameAncestors("development", undefined)).toBe("frame-ancestors 'self' http://localhost:3100");
expect(frameAncestors("production", "javascript:x, https://ok.dev")).toBe("frame-ancestors 'self' https://ok.dev");
```

- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.** Check `@supabase/ssr` 0.12 type for `cookieOptions` accepts `partitioned`; if not, add it inside each `setAll`. Only `https://` origins pass the filter in production.
- [ ] **Step 4: Run tests, lint, build.** Expected: PASS.

### Task 4: The `/demo` entry

**Files:**
- Create: `src/lib/demo/seed.ts`
- Create: `src/app/demo/start/route.ts` (POST)
- Create: `src/app/demo/page.tsx` (client: "Setting up your demo…", calls POST, handles result)
- Create: `src/lib/demo/next-step.ts`
- Modify: `src/lib/supabase/proxy.ts` (`/demo` reachable while signed out)
- Test: `src/lib/demo/seed.test.ts`, `src/lib/demo/next-step.test.ts`

**Interfaces:**
- Consumes: `SAMPLE_BOARDS`, `isGuest`.
- Produces: `seedGuest(db: SeedDb, userId: string): Promise<"seeded" | "already-seeded">` where `SeedDb` is a small interface (`countBoards`, `insertBoard`, `insertCards`, `insertEntries`) implemented over the Supabase server client, so the test uses an in-memory fake.
- Produces: `POST /demo/start` returns JSON `{ status: "ready" | "real-user" | "error", message?: string }`.
- Produces: `nextStepAfterSignIn(r: { status: string; framed: boolean; sessionVisible: boolean }): "go-home" | "open-new-tab" | "show-error"`.

- [ ] **Step 1: Failing tests:** `seedGuest` on empty fake inserts 3 boards with the sample cards in order, notes attached; on a fake with 1 board returns `"already-seeded"` and inserts nothing. `nextStepAfterSignIn`: ready+sessionVisible → go-home; ready+framed+!sessionVisible → open-new-tab; error → show-error; real-user → go-home.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.** Route: if signed in and not guest → `real-user`. If not signed in → `signInAnonymously()`. Then `seedGuest`. Errors → `error` with a short message, logged server-side. Page: after POST, fetch `/` with credentials to check the session stuck; `framed = window.self !== window.top`; "Open the demo in a new tab" uses `target="_blank"` to `/demo`. Error view has "Try again".
- [ ] **Step 4: Run tests, lint, build.** Expected: PASS.

### Task 5: Guest view (banner, hidden controls, server guards)

**Files:**
- Create: `src/components/guest-banner.tsx`
- Modify: `src/app/layout.tsx` (render banner for guests), `src/app/page.tsx` (hide request-access badge for guests), `src/app/boards/[id]/page.tsx` (no request-access UI for guests), `src/app/admin/page.tsx` (guests redirect to `/`), `src/app/admin/actions.ts` (every action returns an error for guests), `src/app/login/page.tsx` ("Try the demo" link to `/demo`)
- Modify: `README.md` (guest demo section, new env vars, Anthony's setup steps)

- [ ] **Step 1:** Implement using `isGuest(user)` from the server client's `auth.getUser()`.
- [ ] **Step 2: Run lint and build.** Expected: PASS.
- [ ] **Step 3: Browser check on localhost** against whatever Supabase the dev server uses; if it can't sign in anonymously, record that and leave live checks to `docs/guest-demo-checks.md`.

### Task 6: Daily cleanup

**Files:**
- Create: `src/lib/demo/cleanup.ts`
- Create: `src/app/api/cron/cleanup-guests/route.ts` (GET)
- Create: `vercel.json` (`{"crons":[{"path":"/api/cron/cleanup-guests","schedule":"0 8 * * *"}]}`)
- Modify: `src/lib/supabase/proxy.ts` (route reachable signed out)
- Test: `src/lib/demo/cleanup.test.ts`

**Interfaces:**
- Produces: `isAuthorizedCron(header: string | null, secret: string | undefined): boolean`
- Produces: `guestsToDelete(users: { id: string; is_anonymous?: boolean; created_at: string }[], now: Date): string[]`

- [ ] **Step 1: Failing tests:** `isAuthorizedCron("Bearer s", "s")` true; `null`, `"Bearer x"`, and any header when secret is `undefined` or `""` → false. `guestsToDelete` keeps real users and guests under 24 h, returns guests at 24 h or older.
- [ ] **Step 2: Run, expect FAIL.**
- [ ] **Step 3: Implement.** Route: 401 unless authorized; page through `admin.auth.admin.listUsers`, `deleteUser` each id; return `{ deleted: n }`.
- [ ] **Step 4: Run tests, lint, build.** Expected: PASS.

### Task 7: Hand-off

- [ ] Final run: `mise exec -- npm test && mise exec -- npm run lint && mise exec -- npm run build`.
- [ ] Tell Anthony, in order: run `0004` in the SQL Editor; turn on anonymous sign-ins (and check whether invite-only "Allow new users to sign up = off" blocks them; if it does, say so); add `CRON_SECRET`, `PORTFOLIO_ORIGINS`, `NEXT_PUBLIC_PORTFOLIO_URL` in Vercel; deploy; run `docs/guest-demo-checks.md`.
- [ ] Portfolio change (in `~/Documents/desktop-portfolio`, only after the live demo works, and only if no other session is editing it): Card Log `mode: 'live'`, `url: 'https://shortcut-duplicate-test.vercel.app/demo'`, `tryIt` text updated, `Walkthrough.tsx` "coming soon" no longer shown.
