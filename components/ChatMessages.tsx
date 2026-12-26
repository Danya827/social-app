"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type Message = {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
};

const time = new Intl.DateTimeFormat("ru-RU", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Moscow",
});

export default function ChatMessages({
  initial,
  userId,
  friendId,
}: {
  initial: Message[];
  userId: string;
  friendId: string;
}) {
  const router = useRouter();
  const [live, setLive] = useState<Message[]>([]);

  // история с сервера и пришедшие по Realtime, без дублей
  const byId = new Map([...initial, ...live].map((m) => [m.id, m]));
  const messages = Array.from(byId.values()).sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)
  );
  const lastId = messages.at(-1)?.id;

  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | undefined;
    let cancelled = false;

    function add(m: Message) {
      const fromFriend = m.sender_id === friendId && m.receiver_id === userId;
      const fromMe = m.sender_id === userId && m.receiver_id === friendId;
      if (fromFriend || fromMe) setLive((list) => [...list, m]);
    }

    async function subscribe() {
      // без токена подписка пойдёт как anon, и RLS не пропустит события
      const { data } = await supabase.auth.getSession();
      if (data.session) await supabase.realtime.setAuth(data.session.access_token);
      if (cancelled) return;

      channel = supabase
        .channel(`chat:${friendId}:${Date.now()}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages", filter: `receiver_id=eq.${userId}` },
          (payload) => add(payload.new as Message)
        )
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages", filter: `sender_id=eq.${userId}` },
          (payload) => add(payload.new as Message)
        )
        .subscribe((status, error) => {
          // догружаем то, что пришло до подписки или во время обрыва связи
          if (status === "SUBSCRIBED") router.refresh();
          if (error) console.error("Realtime:", error.message);
        });
    }

    subscribe();
    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [userId, friendId, router]);

  // прокрутка вниз: при открытии, новом сообщении и после отправки
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      window.scrollTo({ top: document.documentElement.scrollHeight })
    );
    return () => cancelAnimationFrame(frame);
  }, [lastId, initial]);

  if (messages.length === 0) {
    return <p className="text-center text-sm text-gray-500">Сообщений пока нет.</p>;
  }

  return (
    <ul className="space-y-2">
      {messages.map((m) => {
        const mine = m.sender_id === userId;
        return (
          <li key={m.id} className={mine ? "flex justify-end" : "flex justify-start"}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-2 shadow-sm ${mine ? "rounded-br-md bg-blue-600 text-white" : "rounded-bl-md border border-gray-200 bg-white text-gray-900"}`}>
              <p className="whitespace-pre-wrap break-words">{m.content}</p>
              <time dateTime={m.created_at} className={`mt-1 block text-right text-[11px] ${mine ? "text-blue-100" : "text-gray-400"}`}>
                {time.format(new Date(m.created_at))}
              </time>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
