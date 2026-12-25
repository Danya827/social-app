# Соцсеть: Next.js 14 + Supabase

## Запуск
Нужен Node.js 20 или новее.

1. `npm install`
2. Создайте проект на https://supabase.com и выполните `supabase/schema.sql` целиком в SQL Editor.
   Чтобы после регистрации вход был сразу, отключите Confirm email у провайдера Email.
3. `cp .env.local.example .env.local` (Windows: `copy .env.local.example .env.local`)
4. Впишите Project URL и anon (или publishable) key из настроек API проекта.
5. `npm run dev` и откройте http://localhost:3000

Продакшен: `npm run build`, затем `npm start`.

## Структура
- `lib/supabase/client.ts`: клиент для Client Components
- `lib/supabase/server.ts`: клиент для Server Components, Server Actions и Route Handlers
- `middleware.ts`: обновление сессии и защита маршрутов (открыты только /login и /register)
- `app/(auth)`: вход и регистрация
- `app/(app)`: страницы для вошедших (друзья)
- `supabase/schema.sql`: таблицы, RLS, триггер

Для всех таблиц включайте Row Level Security: anon-ключ виден в браузере.
