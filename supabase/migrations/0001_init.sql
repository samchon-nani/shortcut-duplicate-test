-- Internal card-tracking tool: boards / cards / card_entries
-- Run this once in the Supabase SQL editor (or via `supabase db push`).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- boards
-- ---------------------------------------------------------------------------
create table if not exists public.boards (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null,
  created_at timestamptz not null default now()
);

alter table public.boards enable row level security;

create policy "boards_select_own" on public.boards
  for select using (user_id = auth.uid());
create policy "boards_insert_own" on public.boards
  for insert with check (user_id = auth.uid());
create policy "boards_update_own" on public.boards
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "boards_delete_own" on public.boards
  for delete using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- cards
-- ---------------------------------------------------------------------------
create table if not exists public.cards (
  id          uuid primary key default gen_random_uuid(),
  board_id    uuid not null references public.boards (id) on delete cascade,
  title       text not null,
  client_name text,
  status      text not null default 'icebox'
              check (status in ('icebox', 'backlog', 'in_progress', 'done')),
  position    double precision not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists cards_board_status_position_idx
  on public.cards (board_id, status, position);

alter table public.cards enable row level security;

create policy "cards_select_own" on public.cards
  for select using (
    exists (select 1 from public.boards b where b.id = cards.board_id and b.user_id = auth.uid())
  );
create policy "cards_insert_own" on public.cards
  for insert with check (
    exists (select 1 from public.boards b where b.id = cards.board_id and b.user_id = auth.uid())
  );
create policy "cards_update_own" on public.cards
  for update using (
    exists (select 1 from public.boards b where b.id = cards.board_id and b.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.boards b where b.id = cards.board_id and b.user_id = auth.uid())
  );
create policy "cards_delete_own" on public.cards
  for delete using (
    exists (select 1 from public.boards b where b.id = cards.board_id and b.user_id = auth.uid())
  );

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists cards_set_updated_at on public.cards;
create trigger cards_set_updated_at
  before update on public.cards
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- card_entries (the timestamped notes log)
-- ---------------------------------------------------------------------------
create table if not exists public.card_entries (
  id         uuid primary key default gen_random_uuid(),
  card_id    uuid not null references public.cards (id) on delete cascade,
  body       text not null,
  created_at timestamptz not null default now()
);

create index if not exists card_entries_card_created_idx
  on public.card_entries (card_id, created_at);

alter table public.card_entries enable row level security;

create policy "card_entries_select_own" on public.card_entries
  for select using (
    exists (
      select 1 from public.cards c
      join public.boards b on b.id = c.board_id
      where c.id = card_entries.card_id and b.user_id = auth.uid()
    )
  );
create policy "card_entries_insert_own" on public.card_entries
  for insert with check (
    exists (
      select 1 from public.cards c
      join public.boards b on b.id = c.board_id
      where c.id = card_entries.card_id and b.user_id = auth.uid()
    )
  );
create policy "card_entries_delete_own" on public.card_entries
  for delete using (
    exists (
      select 1 from public.cards c
      join public.boards b on b.id = c.board_id
      where c.id = card_entries.card_id and b.user_id = auth.uid()
    )
  );
