import type { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Проверяет, что friendId — принятый друг. Формат проверяется до подстановки в фильтр.
export async function isFriend(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  friendId: string
) {
  if (!UUID.test(friendId) || friendId === userId) return false;
  const { data, error } = await supabase
    .from("friendships")
    .select("id")
    .eq("status", "accepted")
    .or(
      `and(requester_id.eq.${userId},addressee_id.eq.${friendId}),` +
        `and(requester_id.eq.${friendId},addressee_id.eq.${userId})`
    )
    .limit(1);
  if (error) console.error("Проверка дружбы:", error.message);
  return Boolean(data?.length);
}
