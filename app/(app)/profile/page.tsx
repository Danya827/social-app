import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateProfile } from "./actions";

const errors: Record<string, string> = {
  username: "Username: 3–20 символов, латиница, цифры, _",
  taken: "Это имя уже занято",
  name: "Отображаемое имя не длиннее 50 символов",
  avatar: "Ссылка на аватар должна начинаться с https:// и быть не длиннее 500 символов",
  save: "Не удалось сохранить. Попробуйте ещё раз.",
};

const input =
  "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-base font-normal text-gray-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-200";
const label = "block text-sm font-medium text-gray-700";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: { error?: string; saved?: string };
}) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("username, display_name, avatar_url")
    .eq("id", user.id)
    .maybeSingle();
  if (error) console.error("Загрузка профиля:", error.message);
  if (!profile) {
    return (
      <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
        Не удалось загрузить профиль. Обновите страницу.
      </p>
    );
  }

  const name: string = profile.display_name || profile.username;

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        {profile.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profile.avatar_url} alt="Аватар" referrerPolicy="no-referrer"
            className="h-24 w-24 rounded-full object-cover" />
        ) : (
          <span aria-hidden="true"
            className="flex h-24 w-24 items-center justify-center rounded-full bg-blue-100 text-4xl font-semibold uppercase text-blue-700">
            {Array.from(name)[0]}
          </span>
        )}
        <h1 className="max-w-full break-words text-2xl font-bold text-gray-900">{name}</h1>
        <p className="max-w-full break-all text-sm text-gray-500">@{profile.username}</p>
      </div>

      {searchParams.error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {errors[searchParams.error] ?? errors.save}
        </p>
      )}
      {searchParams.saved && (
        <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">Профиль сохранён.</p>
      )}

      {/* key обновляет поля после сохранения */}
      <form key={JSON.stringify(profile)} action={updateProfile} className="space-y-4">
        <label className={label}>
          Username
          <input name="username" defaultValue={profile.username} required autoCapitalize="none" className={input} />
        </label>
        <label className={label}>
          Отображаемое имя
          <input name="display_name" defaultValue={profile.display_name ?? ""} maxLength={50} className={input} />
        </label>
        <label className={label}>
          Ссылка на аватар
          <input name="avatar_url" type="url" defaultValue={profile.avatar_url ?? ""} maxLength={500}
            placeholder="https://" className={input} />
        </label>
        <button className="w-full rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white transition hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-300">
          Сохранить
        </button>
      </form>
    </section>
  );
}
