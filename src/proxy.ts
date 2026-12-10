import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { authCookieOptions } from "@/lib/supabase-cookie-options";
import { supabasePublicConfig } from "@/lib/supabase-public";

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const headers = new Headers(request.headers);
  headers.set("x-site-language", path === "/ru" ? "ru" : path === "/en" ? "en" : "uz");

  let response = NextResponse.next({ request: { headers } });
  if (!path.startsWith("/admin")) return response;
  const credentials = supabasePublicConfig();
  if (!credentials) return response;

  const auth = createServerClient(credentials.url, credentials.key, {
    cookieOptions: authCookieOptions(request.headers),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (updates, responseHeaders) => {
        for (const { name, value } of updates) request.cookies.set(name, value);
        const updatedHeaders = new Headers(request.headers);
        updatedHeaders.set("x-site-language", "uz");
        response = NextResponse.next({ request: { headers: updatedHeaders } });
        for (const { name, value, options } of updates) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(responseHeaders ?? {})) response.headers.set(name, value);
      },
    },
  });

  await auth.auth.getUser();
  return response;
}

export const config = { matcher: ["/", "/ru", "/en", "/admin/:path*"] };
