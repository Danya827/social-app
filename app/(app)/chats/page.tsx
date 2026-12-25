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
      <h1 className="mb-4 text-2xl font-bold">Сообщения</h1>
      {error ? (
        <p role="alert">Не удалось загрузить список. Обновите страницу.</p>
      ) : friends.length === 0 ? (
        <p>
          Друзей пока нет. <Link href="/friends" className="underline">Найти друзей</Link>
        </p>
      ) : (
        <ul className="divide-y">
          {friends.map((p) => (
            <li key={p.id}>
              <Link href={`/chat/${p.id}`} className="block py-3">
                {p.display_name || p.username}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
