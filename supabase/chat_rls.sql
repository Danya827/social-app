-- Выполнить в Supabase: SQL Editor -> New query -> Run (повторный запуск безопасен)
-- Писать можно только принятым друзьям. Выполнять заново после schema.sql.
drop policy if exists "messages_insert_own" on public.messages;
create policy "messages_insert_own" on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and exists (
      select 1 from public.friendships f
      where f.status = 'accepted'
        and ((f.requester_id = sender_id and f.addressee_id = receiver_id)
          or (f.requester_id = receiver_id and f.addressee_id = sender_id))
    )
  );
