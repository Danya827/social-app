-- Выполнить в Supabase: SQL Editor -> New query -> Run (повторный запуск безопасен)
-- Включает Realtime для таблицы messages. Доступ по-прежнему ограничен RLS.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;
