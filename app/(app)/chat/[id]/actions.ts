"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isFriend } from "@/lib/friends";
import { createClient } from "@/lib/supabase/server";

export async function sendMessage(formData: FormData) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const friendId = String(formData.get("id") ?? "");
  if (!(await isFriend(supabase, user.id, friendId))) redirect("/chats");

  const path = `/chat/${friendId}`;
  const content = String(formData.get("content") ?? "").trim();
  if (!content) redirect(path);

  const { error } = await supabase
    .from("messages")
    .insert({ sender_id: user.id, receiver_id: friendId, content });
  if (error) {
    console.error("Отправка сообщения:", error.message);
    redirect(`${path}?error=1`);
  }
  revalidatePath(path);
  redirect(path);
}
