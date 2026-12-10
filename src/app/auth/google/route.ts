import { cookies } from "next/headers";
import { oauthRedirect, oauthReturnCookie, oauthReturnOptions } from "@/lib/oauth-return";
import { createSessionClient, hasGoogleAuth } from "@/lib/supabase-server";
import { safeNext, siteOrigin } from "@/lib/request-validation";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = safeNext(url.searchParams.get("next"));
  const origin = siteOrigin(request);
  const destination = new URL(next, origin);
  const enabled = await hasGoogleAuth();

  // Next can normalize the host in request.url. Use the actual incoming Host for the PKCE cookie.
  const requestHost = request.headers.get("host")?.toLowerCase() ?? url.host;
  if (enabled && requestHost !== destination.host) {
    const start = new URL("/auth/google", origin);
    start.searchParams.set("next", next);
    return oauthRedirect(start);
  }

  const client = enabled ? await createSessionClient() : null;
  if (!client) {
    destination.searchParams.set("auth", "unavailable");
    return oauthRedirect(destination);
  }

  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: new URL("/auth/callback", origin).toString(), skipBrowserRedirect: true },
  });

  if (!error && data.url) {
    const store = await cookies();
    store.set(oauthReturnCookie, next, { ...oauthReturnOptions(origin), maxAge: 600 });
    return oauthRedirect(data.url);
  }
  destination.searchParams.set("auth", "error");
  return oauthRedirect(destination);
}
