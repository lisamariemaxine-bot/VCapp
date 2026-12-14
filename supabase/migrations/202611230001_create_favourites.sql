begin;

create table public.favourites (
  spotify_track_id text not null check (spotify_track_id ~ '^[A-Za-z0-9]{22}$'),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  primary key (user_id, spotify_track_id)
);

alter table public.favourites enable row level security;

revoke all on public.favourites from public, anon, authenticated;
grant select, insert, delete on public.favourites to authenticated;

create policy "Read own favourites" on public.favourites
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Insert own favourites" on public.favourites
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Delete own favourites" on public.favourites
  for delete to authenticated using ((select auth.uid()) = user_id);

commit;
