-- Adds description, a human-readable card number, and an automatic
-- (system-generated) change-history log for cards.
-- Run this in the Supabase SQL editor after 0001_init.sql has already been applied.

alter table public.cards add column if not exists description text;
alter table public.cards add column if not exists card_number bigint generated always as identity unique;

-- ---------------------------------------------------------------------------
-- card_activity (automatic change log, distinct from the manual card_entries notes)
-- ---------------------------------------------------------------------------
create table if not exists public.card_activity (
  id         uuid primary key default gen_random_uuid(),
  card_id    uuid not null references public.cards (id) on delete cascade,
  message    text not null,
  created_at timestamptz not null default now()
);

create index if not exists card_activity_card_created_idx
  on public.card_activity (card_id, created_at);

alter table public.card_activity enable row level security;

create policy "card_activity_select_own" on public.card_activity
  for select using (
    exists (
      select 1 from public.cards c
      join public.boards b on b.id = c.board_id
      where c.id = card_activity.card_id and b.user_id = auth.uid()
    )
  );
-- No insert/update/delete policy for the authenticated role: only the
-- SECURITY DEFINER trigger below writes to this table, so it can't be
-- edited or forged by the app/client.

create or replace function public.log_card_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.card_activity (card_id, message)
    values (new.id, 'Created in ' || new.status);
  elsif tg_op = 'UPDATE' then
    if new.status is distinct from old.status then
      insert into public.card_activity (card_id, message)
      values (new.id, 'Moved from ' || old.status || ' to ' || new.status);
    end if;
    if new.title is distinct from old.title then
      insert into public.card_activity (card_id, message)
      values (new.id, 'Renamed to "' || new.title || '"');
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists cards_log_activity on public.cards;
create trigger cards_log_activity
  after insert or update on public.cards
  for each row execute function public.log_card_activity();
