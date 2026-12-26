"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function fail(code: string): never {
  redirect(`/profile?error=${code}`);
}

export async function updateProfile(formData: FormData) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const displayName = String(formData.get("display_name") ?? "").trim();
  const avatarUrl = String(formData.get("avatar_url") ?? "").trim();

  const current = await supabase.from("profiles").select("username").eq("id", user.id).maybeSingle();
  if (!current.data) fail("save");
  // автоматическое имя (user_…) длиннее 20 символов, поэтому проверяем только новое
  if (username !== current.data.username && !/^[a-z0-9_]{3,20}$/.test(username)) fail("username");
  if (displayName.length > 50) fail("name");
  if (avatarUrl && (avatarUrl.length > 500 || !/^https:\/\/\S+$/i.test(avatarUrl))) fail("avatar");

  const { data, error } = await supabase
    .from("profiles")
    .update({ username, display_name: displayName || null, avatar_url: avatarUrl || null })
    .eq("id", user.id)
    .select("id");
  if (error?.code === "23505") fail("taken");
  if (error || !data?.length) {
    console.error("Сохранение профиля:", error?.message ?? "ни одна строка не изменена");
    fail("save");
  }

  revalidatePath("/", "layout");
  redirect("/profile?saved=1");
}
