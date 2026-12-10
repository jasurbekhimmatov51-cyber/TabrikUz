import { createSessionClient, getCurrentUser, isAdmin } from "@/lib/supabase-server";

export async function GET() {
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
