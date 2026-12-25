import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Profile = { id: string; username: string; display_name: string | null };

export default async function FriendsPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("friendships")
    .select(`
      id,
      requester:profiles!friendships_requester_id_fkey(id, username, display_name),
      addressee:profiles!friendships_addressee_id_fkey(id, username, display_name)
    `)
    .eq("status", "accepted")
    .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

  const rows = (data ?? []) as unknown as {
    id: string; requester: Profile | null; addressee: Profile | null;
  }[];

  const friends = rows
    .map((r) => (r.requester?.id === user.id ? r.addressee : r.requester))
    .filter((p): p is Profile => p !== null)
    .map((p) => ({ id: p.id, name: p.display_name || p.username }))
    .sort((a, b) => a.name.localeCompare(b.name, "ru"));

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Друзья</h1>
      {error ? (
        <p role="alert">Не удалось загрузить список. Обновите страницу.</p>
      ) : friends.length === 0 ? (
        <p>Пока нет друзей.</p>
      ) : (
        <ul className="divide-y">
          {friends.map((f) => (
            <li key={f.id} className="py-2">{f.name}</li>
          ))}
        </ul>
      )}
    </>
  );
}
