-- Выполнить целиком в Supabase: SQL Editor -> New query -> Run (повторный запуск безопасен)

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'blocked')),
  created_at timestamptz not null default now(),
  unique (requester_id, addressee_id),
  check (requester_id <> addressee_id)
);
-- одна связь на пару, в любом направлении
create unique index if not exists friendships_pair_idx on public.friendships
  (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index if not exists friendships_addressee_idx on public.friendships (addressee_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (id) on delete cascade,
  receiver_id uuid not null references public.profiles (id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists messages_sender_idx on public.messages (sender_id, created_at);
create index if not exists messages_receiver_idx on public.messages (receiver_id, created_at);

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.messages enable row level security;

-- Права на таблицы и колонки
revoke all on public.profiles, public.friendships, public.messages from anon, authenticated;
grant select, update (username, display_name, avatar_url) on public.profiles to authenticated;
grant select, delete, insert (requester_id, addressee_id), update (status)
  on public.friendships to authenticated;
grant select, insert (sender_id, receiver_id, content) on public.messages to authenticated;

-- profiles: только свой
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- friendships
drop policy if exists "friendships_select_own" on public.friendships;
create policy "friendships_select_own" on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));
drop policy if exists "friendships_insert_request" on public.friendships;
create policy "friendships_insert_request" on public.friendships for insert to authenticated
  with check (requester_id = (select auth.uid()) and status = 'pending');
-- принять или заблокировать может только получатель заявки
drop policy if exists "friendships_update_addressee" on public.friendships;
create policy "friendships_update_addressee" on public.friendships for update to authenticated
  using (addressee_id = (select auth.uid()))
  with check (addressee_id = (select auth.uid()));
-- заблокированный не может удалить блокировку
drop policy if exists "friendships_delete_own" on public.friendships;
create policy "friendships_delete_own" on public.friendships for delete to authenticated
  using (
    addressee_id = (select auth.uid())
    or (requester_id = (select auth.uid()) and status <> 'blocked')
  );

-- messages
drop policy if exists "messages_select_own" on public.messages;
create policy "messages_select_own" on public.messages for select to authenticated
  using ((select auth.uid()) in (sender_id, receiver_id));
drop policy if exists "messages_insert_own" on public.messages;
create policy "messages_insert_own" on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and not exists (
      select 1 from public.friendships f
      where f.status = 'blocked'
        and ((f.requester_id = sender_id and f.addressee_id = receiver_id)
          or (f.requester_id = receiver_id and f.addressee_id = sender_id))
    )
  );

-- Профиль при регистрации
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  fallback text := 'user_' || replace(new.id::text, '-', '');
  wanted text := nullif(btrim(new.raw_user_meta_data ->> 'username'), '');
  shown text := new.raw_user_meta_data ->> 'display_name';
  avatar text := new.raw_user_meta_data ->> 'avatar_url';
begin
  begin
    insert into public.profiles (id, username, display_name, avatar_url)
    values (new.id, coalesce(wanted, fallback), shown, avatar);
  exception when unique_violation then
    -- имя занято: регистрация не падает, ставим запасное
    insert into public.profiles (id, username, display_name, avatar_url)
    values (new.id, fallback, shown, avatar);
  end;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Профили для тех, кто зарегистрировался раньше
insert into public.profiles (id, username)
select id, 'user_' || replace(id::text, '-', '') from auth.users
on conflict do nothing;

-- проверка, свободно ли имя (без доступа к чужим профилям)
create or replace function public.username_available(name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select not exists (select 1 from public.profiles where lower(username) = lower(name));
$$;
grant execute on function public.username_available(text) to anon, authenticated;

-- видеть профили принятых друзей
drop policy if exists "profiles_select_friends" on public.profiles;
create policy "profiles_select_friends" on public.profiles for select to authenticated
  using (
    exists (
      select 1 from public.friendships f
      where f.status = 'accepted'
        and ((f.requester_id = (select auth.uid()) and f.addressee_id = profiles.id)
          or (f.addressee_id = (select auth.uid()) and f.requester_id = profiles.id))
    )
  );
