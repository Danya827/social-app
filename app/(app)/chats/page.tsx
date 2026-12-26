import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Profile = { id: string; username: string; display_name: string | null };

export default async function ChatsPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const links = await supabase
    .from("friendships")
    .select("requester_id, addressee_id")
    .eq("status", "accepted")
    .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);
  const ids = (links.data ?? []).map((f) =>
    f.requester_id === user.id ? f.addressee_id : f.requester_id
  );
  const people = ids.length
    ? await supabase.from("profiles").select("id, username, display_name").in("id", ids).order("username")
    : null;
  const error = links.error || people?.error;
  if (error) console.error("Загрузка диалогов:", error.message);
  const friends = (people?.data ?? []) as Profile[];

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold text-gray-900">Сообщения</h1>
      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">Не удалось загрузить список. Обновите страницу.</p>
      ) : friends.length === 0 ? (
        <p className="rounded-2xl border border-gray-100 bg-white p-5 text-center text-gray-500 shadow-sm">
          Друзей пока нет. <Link href="/friends" className="text-blue-600 hover:underline">Найти друзей</Link>
        </p>
      ) : (
        <ul className="space-y-3">
          {friends.map((p) => (
            <li key={p.id}>
              <Link href={`/chat/${p.id}`}
                className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition hover:shadow-md focus-visible:ring-2 focus-visible:ring-blue-300">
                <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 font-semibold uppercase text-blue-700">
                  {(p.display_name || p.username).slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1 truncate font-medium text-gray-900">
                  {p.display_name || p.username}
                </span>
                <span aria-hidden="true" className="text-gray-400">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
