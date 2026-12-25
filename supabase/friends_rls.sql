-- Выполнить в Supabase: SQL Editor -> New query -> Run (повторный запуск безопасен)
begin;

alter table public.friendships enable row level security;
alter table public.profiles enable row level security;

-- Менять можно только status: иначе получатель мог бы подменить requester_id
revoke insert, update on public.friendships from anon, authenticated;
grant select, delete on public.friendships to authenticated;
grant insert (requester_id, addressee_id, status) on public.friendships to authenticated;
grant update (status) on public.friendships to authenticated;
grant select on public.profiles to authenticated;

drop policy if exists "friendships_select_own" on public.friendships;
create policy "friendships_select_own" on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));

drop policy if exists "friendships_insert_request" on public.friendships;
create policy "friendships_insert_request" on public.friendships for insert to authenticated
  with check (requester_id = (select auth.uid()) and status = 'pending');

drop policy if exists "friendships_update_addressee" on public.friendships;
create policy "friendships_update_addressee" on public.friendships for update to authenticated
  using (addressee_id = (select auth.uid()))
  with check (addressee_id = (select auth.uid()));

drop policy if exists "friendships_delete_own" on public.friendships;
create policy "friendships_delete_own" on public.friendships for delete to authenticated
  using (
    addressee_id = (select auth.uid())
    or (requester_id = (select auth.uid()) and status <> 'blocked')
  );

drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated" on public.profiles for select to authenticated
  using (true);

commit;

-- Все действующие политики: лишних для этих двух таблиц быть не должно
select tablename, policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'public' and tablename in ('friendships', 'profiles')
order by tablename, cmd;
