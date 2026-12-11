import { createSessionClient } from "@/lib/supabase-server";
import { safeNext, sameOrigin, siteOrigin } from "@/lib/request-validation";
import { clearTelegramSession } from "@/lib/telegram-auth";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "forbidden" }, { status: 403 });
  await clearTelegramSession();
  const client = await createSessionClient();
  const result = await client?.auth.signOut({ scope: "local" });
  if (result?.error && result.error.code !== "session_not_found") {
    return Response.json({ error: "signout_failed" }, { status: 502 });
  }
  let next = "/";
  const contentType = request.headers.get("content-type");
  if (contentType?.startsWith("application/x-www-form-urlencoded") && Number(request.headers.get("content-length")) <= 4096) {
    const form = new URLSearchParams(await request.text());
    next = safeNext(form.get("next"));
  }
  return Response.redirect(new URL(next, siteOrigin(request)), 303);
}
