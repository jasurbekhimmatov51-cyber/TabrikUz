export const oauthReturnCookie = "tabrikuz_oauth_next";

export function oauthRedirect(destination: URL | string) {
  return new Response(null, {
    status: 302,
    headers: { Location: destination.toString(), "Cache-Control": "private, no-store" },
  });
}

export function oauthReturnOptions(origin: string) {
  return {
    path: "/auth/callback",
    sameSite: "lax" as const,
    secure: origin.startsWith("https://"),
    httpOnly: true,
  };
}
