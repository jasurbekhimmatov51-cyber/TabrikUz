import { cookies } from "next/headers";
import { oauthRedirect, oauthReturnCookie, oauthReturnOptions } from "@/lib/oauth-return";
import { createSessionClient } from "@/lib/supabase-server";
import { safeNext, siteOrigin } from "@/lib/request-validation";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = siteOrigin(request);
  const store = await cookies();
  const destination = new URL(safeNext(store.get(oauthReturnCookie)?.value ?? null), origin);
  store.set(oauthReturnCookie, "", { ...oauthReturnOptions(origin), maxAge: 0 });

  const code = url.searchParams.get("code");
  const client = code ? await createSessionClient() : null;
  if (client && code) {
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) {
      destination.searchParams.set("auth", "confirmed");
      return oauthRedirect(destination);
    }
  }
  destination.searchParams.set("auth", "error");
  return oauthRedirect(destination);
}
