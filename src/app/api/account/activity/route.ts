import { activityLimit, type AccountActivity } from "@/lib/account-activity";
import { createSessionClient, getCurrentUser } from "@/lib/supabase-server";
import { getTelegramSession } from "@/lib/telegram-auth";

function reply(body: { activity: AccountActivity[] } | { error: string }, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET() {
  const telegram = await getTelegramSession();
  if (telegram) return reply({ activity: [] });
  const client = await createSessionClient();
  if (!client) return reply({ error: "unconfigured" }, 503);
  const user = await getCurrentUser(client);
  if (!user || user.is_anonymous) return reply({ error: "sign_in_required" }, 401);

  const { data, error } = await client.from("account_activity")
    .select("id, event, category, locale, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(activityLimit);
  if (error) return reply({ error: "activity_unavailable" }, 502);
  return reply({
    activity: data.map(({ id, event, category, locale, created_at }) => ({
      id, event, category, locale, createdAt: created_at,
    })),
  });
}
