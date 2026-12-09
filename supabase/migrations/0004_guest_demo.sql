-- 0004: guest demo
--
-- Guests are visitors signed in through /demo with Supabase anonymous
-- sign-in. Their login token carries is_anonymous = true.
--
-- What this does:
--   * profiles: guests get a row too (email is required, so they get the
--     placeholder 'guest'), marked is_guest = true so the Admin page can
--     leave them out.
--   * boards: a guest sees only their own boards. Real users (admins
--     included) no longer see boards owned by guests.
--   * limits: a guest can own at most 10 boards and 100 cards per board.
--   * access requests: guests can't create them.
--
-- Run this AFTER 0003 and BEFORE turning on "Allow anonymous sign-ins".
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- True when the current request comes from a guest.
create or replace function public.is_guest()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
$$;

grant execute on function public.is_guest() to authenticated;

-- True when the given user is a guest. SECURITY DEFINER because
-- auth.users is not readable by signed-in users.
create or replace function public.is_guest_user(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select u.is_anonymous from auth.users u where u.id = p_user_id),
    false
  );
$$;

grant execute on function public.is_guest_user(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- profiles: guest marker, and new-user trigger that works without an email
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists is_guest boolean not null default false;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role, is_guest)
  values (
    new.id,
    coalesce(new.email, 'guest'),
    'user',
    coalesce(new.is_anonymous, false)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- boards
-- ---------------------------------------------------------------------------
drop policy if exists "boards_select_all_authenticated" on public.boards;
drop policy if exists "boards_select" on public.boards;

create policy "boards_select" on public.boards
  for select using (
    auth.uid() is not null
    and (
      user_id = auth.uid()
      or (not public.is_guest() and not public.is_guest_user(boards.user_id))
    )
  );

drop policy if exists "boards_insert_own" on public.boards;

create policy "boards_insert_own" on public.boards
  for insert with check (
    user_id = auth.uid()
    and (
      not public.is_guest()
      or (select count(*) from public.boards b where b.user_id = auth.uid()) < 10
    )
  );

-- ---------------------------------------------------------------------------
-- cards
-- ---------------------------------------------------------------------------
drop policy if exists "cards_insert_access" on public.cards;

create policy "cards_insert_access" on public.cards
  for insert with check (
    public.can_access_board(cards.board_id)
    and (
      not public.is_guest()
      or (select count(*) from public.cards c where c.board_id = cards.board_id) < 100
    )
  );

-- ---------------------------------------------------------------------------
-- access_requests
-- ---------------------------------------------------------------------------
drop policy if exists "access_requests_insert_own" on public.access_requests;

create policy "access_requests_insert_own" on public.access_requests
  for insert with check (requester_id = auth.uid() and not public.is_guest());
