import Link from "next/link";
import { redirect } from "next/navigation";
import ChatMessages, { type Message } from "@/components/ChatMessages";
import { isFriend } from "@/lib/friends";
import { createClient } from "@/lib/supabase/server";
import { sendMessage } from "./actions";

export default async function ChatPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { error?: string };
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const friendId = params.id;
  if (!(await isFriend(supabase, user.id, friendId))) return <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">Нет доступа</p>;

  const [profile, history] = await Promise.all([
    supabase.from("profiles").select("username, display_name").eq("id", friendId).maybeSingle(),
    // берём 200 последних и ниже разворачиваем в хронологический порядок
    supabase
      .from("messages")
      .select("id, sender_id, receiver_id, content, created_at")
      .or(
        `and(sender_id.eq.${user.id},receiver_id.eq.${friendId}),` +
          `and(sender_id.eq.${friendId},receiver_id.eq.${user.id})`
      )
      .order("created_at", { ascending: false })
      .limit(200),
  ]);
  if (history.error) console.error("Загрузка messages:", history.error.message);
  const messages = ((history.data ?? []) as Message[]).reverse();

  return (
    <div className="flex min-h-[70vh] flex-col gap-4">
      <div className="rounded-2xl border border-gray-100 bg-white px-4 py-3 shadow-sm">
        <Link href="/chats" className="text-sm text-blue-600 hover:underline">← Сообщения</Link>
        <h1 className="truncate text-xl font-bold text-gray-900">
          {profile.data?.display_name || profile.data?.username || "Пользователь"}
        </h1>
      </div>

      {history.error ? (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">Не удалось загрузить сообщения. Обновите страницу.</p>
      ) : (
        <ChatMessages key={friendId} initial={messages} userId={user.id} friendId={friendId} />
      )}

      {searchParams.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">Не удалось отправить сообщение.</p>}

      <form action={sendMessage} className="sticky bottom-0 mt-auto flex items-end gap-2 bg-gray-50 py-3">
        <input type="hidden" name="id" value={friendId} />
        {/* key очищает поле после отправки, а входящие не стирают черновик */}
        <textarea
          key={messages.filter((m) => m.sender_id === user.id).at(-1)?.id ?? "empty"}
          name="content"
          required
          maxLength={4000}
          rows={2}
          aria-label="Сообщение"
          placeholder="Сообщение"
          className="min-w-0 flex-1 resize-none rounded-2xl border border-gray-300 bg-white px-4 py-2 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-200"
        />
        <button className="shrink-0 rounded-full bg-blue-600 px-4 py-2 font-semibold text-white transition hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-300">Отправить</button>
      </form>
    </div>
  );
}
