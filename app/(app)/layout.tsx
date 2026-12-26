import { revalidatePath } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function signOut() {
  "use server";
  await createClient().auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles").select("username, display_name").eq("id", user.id).maybeSingle();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <div className="order-1 mr-auto min-w-0 flex-1">
            <p className="text-lg font-bold text-blue-600">Соцсеть</p>
            <p className="truncate text-xs text-gray-500">
              {profile?.display_name || profile?.username || user.email}
            </p>
          </div>
          <nav className="order-3 flex w-full gap-1 sm:order-2 sm:w-auto">
            <Link href="/friends" className="rounded-lg px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100">Друзья</Link>
            <Link href="/chats" className="rounded-lg px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100">Сообщения</Link>
            <Link href="/profile" className="rounded-lg px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100">Профиль</Link>
          </nav>
          <form action={signOut} className="order-2 shrink-0 sm:order-3">
            <button className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100">
              Выйти
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-xl p-4">{children}</main>
    </div>
  );
}
