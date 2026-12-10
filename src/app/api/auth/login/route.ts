import { authResponse, passwordAuthError, readPasswordRequest } from "@/lib/password-auth";
import { sameOrigin } from "@/lib/request-validation";
import { createSessionClient, hasPasswordAuth } from "@/lib/supabase-server";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return authResponse({ error: "forbidden" }, 403);
  if (!hasPasswordAuth()) return authResponse({ error: "auth_unavailable" }, 503);
  const input = await readPasswordRequest(request);
  if (!input) return authResponse({ error: "invalid_input" }, 400);

  try {
    const client = await createSessionClient();
    if (!client) return authResponse({ error: "auth_unavailable" }, 503);
    const { data, error } = await client.auth.signInWithPassword({ email: input.email, password: input.password });
    if (error) return passwordAuthError(error);
    return data.session ? authResponse({ ok: true }) : authResponse({ error: "auth_unavailable" }, 503);
  } catch {
    return authResponse({ error: "auth_unavailable" }, 503);
  }
}
