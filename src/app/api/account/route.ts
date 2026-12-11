import { createSessionClient, getCurrentUser, isAdmin } from "@/lib/supabase-server";
import { getTelegramSession } from "@/lib/telegram-auth";

export async function GET() {
  const telegram = await getTelegramSession();
  if (telegram) return Response.json({
    user: { id: `telegram-${telegram.telegram_id}`, email: null, name: telegram.first_name },
    premium: telegram.is_premium, admin: false, configured: true, provider: "telegram",
  }, { headers: { "Cache-Control": "private, no-store" } });
  const client = await createSessionClient();
  const user = await getCurrentUser(client);
  if (!client || !user) return Response.json({ user: null, premium: false, admin: false, configured: Boolean(client) });

  const { data, error } = await client.from("profiles").select("is_premium").eq("id", user.id).maybeSingle();
  if (error) return Response.json({ error: "account_unavailable" }, { status: 502 });

  return Response.json({
    user: { id: user.id, email: user.email ?? null, name: user.user_metadata?.full_name ?? user.user_metadata?.name ?? null },
    premium: data?.is_premium === true,
    admin: isAdmin(user),
    configured: true,
  }, { headers: { "Cache-Control": "private, no-store" } });
}
