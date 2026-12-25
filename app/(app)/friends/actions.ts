"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function getSession() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, userId: user.id };
}

function finish(formData: FormData, failed: boolean): never {
  const params = new URLSearchParams();
  const q = String(formData.get("q") ?? "");
  if (q) params.set("q", q);
  if (failed) params.set("error", "1");
  revalidatePath("/friends");
  redirect(params.size ? `/friends?${params}` : "/friends");
}

export async function addFriend(formData: FormData) {
  const { supabase, userId } = await getSession();
  const { error } = await supabase.from("friendships").insert({
    requester_id: userId,
    addressee_id: String(formData.get("id")),
    status: "pending",
  });
  if (error) console.error("Добавление в друзья:", error.message);
  finish(formData, Boolean(error));
}

export async function acceptRequest(formData: FormData) {
  const { supabase, userId } = await getSession();
  const { data, error } = await supabase
    .from("friendships")
    .update({ status: "accepted" })
    .eq("id", String(formData.get("id")))
    .eq("addressee_id", userId)
    .eq("status", "pending")
    .select("id");
  const failed = error?.message ?? (data?.length ? null : "ни одна строка не изменена (проверьте RLS)");
  if (failed) console.error("Принятие заявки:", failed);
  finish(formData, Boolean(failed));
}

export async function rejectRequest(formData: FormData) {
  const { supabase, userId } = await getSession();
  const { data, error } = await supabase
    .from("friendships")
    .delete()
    .eq("id", String(formData.get("id")))
    .eq("addressee_id", userId)
    .eq("status", "pending")
    .select("id");
  const failed = error?.message ?? (data?.length ? null : "ни одна строка не удалена (проверьте RLS)");
  if (failed) console.error("Отклонение заявки:", failed);
  finish(formData, Boolean(failed));
}
