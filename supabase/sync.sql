-- Shutterpath cloud sync: one private copy of app data per signed-in user.
create table if not exists public.saves (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null check (pg_column_size(data) < 2000000),
  updated_at timestamptz not null default now()
);

alter table public.saves enable row level security;

revoke all on public.saves from anon, authenticated;
grant select, insert, update, delete on public.saves to authenticated;

drop policy if exists "own save" on public.saves;
create policy "own save" on public.saves
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
