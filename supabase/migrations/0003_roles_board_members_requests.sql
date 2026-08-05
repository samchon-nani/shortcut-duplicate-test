-- Adds roles (admin/user), shared board membership, and a request-access
-- workflow so any signed-in user can browse all boards but needs approval
-- to see a board's contents.
-- Run this in the Supabase SQL editor after 0001 and 0002 have been applied.

-- ---------------------------------------------------------------------------
-- profiles (one row per auth.users row, holds role)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  role       text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Backfill: the trigger below only fires on *future* auth.users inserts, so
-- any account that already exists needs a profiles row created here first.
insert into public.profiles (id, email, role)
select id, email, 'user' from auth.users
on conflict (id) do nothing;

-- SECURITY DEFINER so a policy on profiles that calls is_admin() doesn't
-- recurse into evaluating profiles' own RLS again.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to authenticated;

create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

-- No self-service update policy: role changes are admin-only, there's no UI
-- for a user to edit their own profile.
create policy "profiles_update_admin" on public.profiles
  for update using (public.is_admin()) with check (public.is_admin());

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, 'user')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- board_members (admin-assigned or request-approved access to a board)
-- ---------------------------------------------------------------------------
create table if not exists public.board_members (
  board_id   uuid not null references public.boards (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (board_id, user_id)
);

alter table public.board_members enable row level security;

create policy "board_members_select" on public.board_members
  for select using (user_id = auth.uid() or public.is_admin());

-- Direct writes are admin-only; the request-access approval path grants
-- membership via a SECURITY DEFINER trigger instead (see access_requests
-- below), so board owners never need direct write access to this table.
create policy "board_members_insert_admin" on public.board_members
  for insert with check (public.is_admin());
create policy "board_members_delete_admin" on public.board_members
  for delete using (public.is_admin());

-- ---------------------------------------------------------------------------
-- can_access_board: owner, admin, or member. Reused across boards/cards/
-- card_entries/card_activity RLS instead of repeating this exists() four
-- times, and exposed as an RPC so the board page can check access directly.
-- ---------------------------------------------------------------------------
create or replace function public.can_access_board(p_board_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.boards b
    where b.id = p_board_id
      and (
        b.user_id = auth.uid()
        or public.is_admin()
        or exists (
          select 1 from public.board_members bm
          where bm.board_id = b.id and bm.user_id = auth.uid()
        )
      )
  );
$$;

grant execute on function public.can_access_board(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- boards: open up select to every signed-in user (board directory), but
-- keep write access scoped to owner/admin.
-- ---------------------------------------------------------------------------
drop policy if exists "boards_select_own" on public.boards;
drop policy if exists "boards_update_own" on public.boards;
drop policy if exists "boards_delete_own" on public.boards;
-- boards_insert_own from 0001 is left in place unchanged.

create policy "boards_select_all_authenticated" on public.boards
  for select using (auth.uid() is not null);

create policy "boards_update_owner_or_admin" on public.boards
  for update using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy "boards_delete_owner_or_admin" on public.boards
  for delete using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- cards / card_entries / card_activity: replace owner-only RLS with
-- can_access_board (owner, admin, or member) across all four operations
-- (card_activity keeps select-only, matching 0002's original design where
-- only the log_card_activity trigger writes rows).
-- ---------------------------------------------------------------------------
drop policy if exists "cards_select_own" on public.cards;
drop policy if exists "cards_insert_own" on public.cards;
drop policy if exists "cards_update_own" on public.cards;
drop policy if exists "cards_delete_own" on public.cards;

create policy "cards_select_access" on public.cards
  for select using (public.can_access_board(cards.board_id));
create policy "cards_insert_access" on public.cards
  for insert with check (public.can_access_board(cards.board_id));
create policy "cards_update_access" on public.cards
  for update using (public.can_access_board(cards.board_id))
  with check (public.can_access_board(cards.board_id));
create policy "cards_delete_access" on public.cards
  for delete using (public.can_access_board(cards.board_id));

drop policy if exists "card_entries_select_own" on public.card_entries;
drop policy if exists "card_entries_insert_own" on public.card_entries;
drop policy if exists "card_entries_delete_own" on public.card_entries;

create policy "card_entries_select_access" on public.card_entries
  for select using (
    exists (
      select 1 from public.cards c
      where c.id = card_entries.card_id and public.can_access_board(c.board_id)
    )
  );
create policy "card_entries_insert_access" on public.card_entries
  for insert with check (
    exists (
      select 1 from public.cards c
      where c.id = card_entries.card_id and public.can_access_board(c.board_id)
    )
  );
create policy "card_entries_delete_access" on public.card_entries
  for delete using (
    exists (
      select 1 from public.cards c
      where c.id = card_entries.card_id and public.can_access_board(c.board_id)
    )
  );

drop policy if exists "card_activity_select_own" on public.card_activity;

create policy "card_activity_select_access" on public.card_activity
  for select using (
    exists (
      select 1 from public.cards c
      where c.id = card_activity.card_id and public.can_access_board(c.board_id)
    )
  );

-- ---------------------------------------------------------------------------
-- access_requests: a user without board access requests it; the board owner
-- (or an admin) approves/denies. Approval auto-grants board_members via
-- trigger, so the owner-facing UI only ever needs to update this table.
-- ---------------------------------------------------------------------------
create table if not exists public.access_requests (
  id           uuid primary key default gen_random_uuid(),
  board_id     uuid not null references public.boards (id) on delete cascade,
  requester_id uuid not null references public.profiles (id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending', 'approved', 'denied')),
  created_at   timestamptz not null default now(),
  responded_at timestamptz,
  unique (board_id, requester_id)
);

alter table public.access_requests enable row level security;

create policy "access_requests_select_access" on public.access_requests
  for select using (
    requester_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.boards b where b.id = access_requests.board_id and b.user_id = auth.uid())
  );

create policy "access_requests_insert_own" on public.access_requests
  for insert with check (requester_id = auth.uid());

-- Requesters may update their own row, but only to reset a denied/approved
-- request back to 'pending' (re-request) — they can never set 'approved'
-- themselves. Board owners/admins can set any status.
create policy "access_requests_update_access" on public.access_requests
  for update using (
    requester_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.boards b where b.id = access_requests.board_id and b.user_id = auth.uid())
  )
  with check (
    (requester_id = auth.uid() and status = 'pending')
    or public.is_admin()
    or exists (select 1 from public.boards b where b.id = access_requests.board_id and b.user_id = auth.uid())
  );

create or replace function public.grant_board_membership()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status and new.status in ('approved', 'denied') then
    new.responded_at = now();
  end if;

  if new.status = 'approved' and old.status is distinct from new.status then
    insert into public.board_members (board_id, user_id)
    values (new.board_id, new.requester_id)
    on conflict do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists access_requests_grant_membership on public.access_requests;
create trigger access_requests_grant_membership
  before update on public.access_requests
  for each row execute function public.grant_board_membership();
