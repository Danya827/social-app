import Link from "next/link";
import { redirect } from "next/navigation";
import { isFriend } from "@/lib/friends";
import { createClient } from "@/lib/supabase/server";
import { sendMessage } from "./actions";

type Message = { id: string; sender_id: string; content: string; created_at: string };

const time = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Moscow",
});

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
  if (!(await isFriend(supabase, user.id, friendId))) return <p role="alert">Нет доступа</p>;

  const [profile, history] = await Promise.all([
    supabase.from("profiles").select("username, display_name").eq("id", friendId).maybeSingle(),
    // берём 200 последних и ниже разворачиваем в хронологический порядок
    supabase
      .from("messages")
      .select("id, sender_id, content, created_at")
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
    <div className="space-y-4">
      <div>
        <Link href="/chats" className="text-sm underline">← Сообщения</Link>
        <h1 className="text-xl font-bold">
          {profile.data?.display_name || profile.data?.username || "Пользователь"}
        </h1>
      </div>

      {history.error ? (
        <p role="alert">Не удалось загрузить сообщения. Обновите страницу.</p>
      ) : messages.length === 0 ? (
        <p>Сообщений пока нет.</p>
      ) : (
        <ul className="space-y-2">
          {messages.map((m) => {
            const mine = m.sender_id === user.id;
            return (
              <li key={m.id} className={mine ? "flex justify-end" : "flex justify-start"}>
                <div className={`max-w-[80%] rounded-lg px-3 py-2 ${mine ? "bg-blue-700 text-white" : "border"}`}>
                  <p className="whitespace-pre-wrap break-words">{m.content}</p>
                  <time dateTime={m.created_at} className="text-xs opacity-70">
                    {time.format(new Date(m.created_at))}
                  </time>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {searchParams.error && <p role="alert">Не удалось отправить сообщение.</p>}

      <form action={sendMessage} className="flex items-end gap-2">
        <input type="hidden" name="id" value={friendId} />
        {/* key очищает поле после успешной отправки */}
        <textarea
          key={messages.at(-1)?.id ?? "empty"}
          name="content"
          required
          maxLength={4000}
          rows={2}
          aria-label="Сообщение"
          placeholder="Сообщение"
          className="min-w-0 flex-1 rounded border border-gray-400 p-2"
        />
        <button className="rounded bg-blue-700 px-3 py-2 text-white">Отправить</button>
      </form>
    </div>
  );
}
