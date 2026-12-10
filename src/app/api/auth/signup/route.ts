import { authResponse, passwordAuthError, readPasswordRequest } from "@/lib/password-auth";
import { sameOrigin, siteOrigin } from "@/lib/request-validation";
import { createSessionClient, hasPasswordSignup } from "@/lib/supabase-server";

const duplicateAccountCodes = new Set(["email_exists", "identity_already_exists", "user_already_exists"]);

export async function POST(request: Request) {
  if (!sameOrigin(request)) return authResponse({ error: "forbidden" }, 403);
  if (!hasPasswordSignup()) return authResponse({ error: "signup_unavailable" }, 503);
  const input = await readPasswordRequest(request, true);
  if (!input) return authResponse({ error: "invalid_input" }, 400);

  try {
    // Keep the email confirmation verifier. Explicit login handles any session.
    const client = await createSessionClient({ verifierOnly: true });
    if (!client) return authResponse({ error: "auth_unavailable" }, 503);
    const { error } = await client.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        emailRedirectTo: new URL("/auth/callback", siteOrigin(request)).toString(),
        data: input.name ? { full_name: input.name } : undefined,
      },
    });
    if (error?.code === "signup_disabled" || error?.code === "email_provider_disabled") {
      return authResponse({ error: "signup_unavailable" }, 503);
    }
    if (error && (!error.code || !duplicateAccountCodes.has(error.code))) {
      return passwordAuthError(error, true);
    }
    return authResponse({ ok: true, confirmation: "check_email" });
  } catch {
    return authResponse({ error: "auth_unavailable" }, 503);
  }
}
