import { revalidatePath } from "next/cache";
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
    <>
      <header className="flex items-center justify-between gap-4 border-b p-4">
        <span className="truncate font-semibold">
          {profile?.display_name || profile?.username || user.email}
        </span>
        <form action={signOut}>
          <button className="rounded border px-3 py-1">Выйти</button>
        </form>
      </header>
      <main className="mx-auto max-w-xl p-4">{children}</main>
    </>
  );
}
