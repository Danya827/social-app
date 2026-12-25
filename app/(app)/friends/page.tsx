import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { acceptRequest, addFriend, rejectRequest } from "./actions";

type Profile = { id: string; username: string; display_name: string | null };
type Friendship = { id: string; requester_id: string; addressee_id: string; status: string };

const button = "rounded bg-blue-700 px-3 py-1 text-white";
const outline = "rounded border px-3 py-1";
const row = "flex items-center justify-between gap-3 py-2";

export default async function FriendsPage({
  searchParams,
}: {
  searchParams: { q?: string | string[]; error?: string };
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const q = String(searchParams.q ?? "").trim().slice(0, 50);

  const links = await supabase
    .from("friendships")
    .select("id, requester_id, addressee_id, status")
    .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);
  if (links.error) console.error("Загрузка friendships:", links.error.message);
  const rows = (links.data ?? []) as Friendship[];

  const otherId = (f: Friendship) => (f.requester_id === user.id ? f.addressee_id : f.requester_id);
  const incoming = rows.filter((f) => f.status === "pending" && f.addressee_id === user.id);
  const accepted = rows.filter((f) => f.status === "accepted");

  const ids = [...incoming, ...accepted].map(otherId);
  const people = ids.length
    ? await supabase.from("profiles").select("id, username, display_name").in("id", ids)
    : null;
  if (people?.error) console.error("Загрузка profiles:", people.error.message);
  const byId = new Map(((people?.data ?? []) as Profile[]).map((p) => [p.id, p]));
  const name = (id: string) => byId.get(id)?.display_name || byId.get(id)?.username || "Пользователь";

  const search = q
    ? await supabase
        .from("profiles")
        .select("id, username, display_name")
        .ilike("username", `%${q.replace(/[\\%_]/g, "\\$&")}%`)
        .neq("id", user.id)
        .order("username")
        .limit(20)
    : null;
  if (search?.error) console.error("Поиск profiles:", search.error.message);
  const found = (search?.data ?? []) as Profile[];

  const loadFailed = Boolean(links.error || people?.error);

  return (
    <div className="space-y-8">
      {searchParams.error && <p role="alert">Не удалось выполнить действие. Попробуйте ещё раз.</p>}

      <section>
        <h2 className="mb-2 text-xl font-bold">Поиск пользователей</h2>
        <form action="/friends" className="flex gap-2">
          <input key={q} name="q" defaultValue={q} aria-label="Username" placeholder="username"
            className="min-w-0 flex-1 rounded border border-gray-400 p-2" />
          <button className={button}>Найти</button>
        </form>
        {search?.error ? (
          <p role="alert" className="mt-2">Поиск не удался.</p>
        ) : q && found.length === 0 ? (
          <p className="mt-2">Никого не найдено.</p>
        ) : (
          <ul className="divide-y">
            {found.map((p) => {
              const link = rows.find((f) => otherId(f) === p.id);
              return (
                <li key={p.id} className={row}>
                  <span className="truncate">{p.display_name ? `${p.display_name} (@${p.username})` : p.username}</span>
                  {links.error ? null : !link ? (
                    <form action={addFriend}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="q" value={q} />
                      <button className={button}>Добавить в друзья</button>
                    </form>
                  ) : (
                    <span className="text-sm">
                      {link.status === "accepted" ? "Уже в друзьях"
                        : link.status !== "pending" ? "Недоступно"
                        : link.requester_id === user.id ? "Заявка отправлена"
                        : "Ждёт вашего ответа"}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {loadFailed && <p role="alert">Не удалось загрузить список. Обновите страницу.</p>}

      {!loadFailed && (
        <>
          <section>
            <h2 className="mb-2 text-xl font-bold">Входящие заявки</h2>
            {incoming.length === 0 ? (
              <p>Новых заявок нет.</p>
            ) : (
              <ul className="divide-y">
                {incoming.map((f) => (
                  <li key={f.id} className={row}>
                    <span className="truncate">{name(f.requester_id)}</span>
                    <form className="flex gap-2">
                      <input type="hidden" name="id" value={f.id} />
                      <input type="hidden" name="q" value={q} />
                      <button formAction={acceptRequest} className={button}>Принять</button>
                      <button formAction={rejectRequest} className={outline}>Отклонить</button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="mb-2 text-xl font-bold">Мои друзья</h2>
            {accepted.length === 0 ? (
              <p>Друзей пока нет. Найдите пользователя и добавьте в друзья</p>
            ) : (
              <ul className="divide-y">
                {accepted.map((f) => (
                  <li key={f.id} className={row}>
                    <span className="truncate">{name(otherId(f))}</span>
                    <Link href={`/chat/${otherId(f)}`} className={outline}>Написать</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
