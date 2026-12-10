export function authCookieOptions(headers: Pick<Headers, "get">) {
  const forwardedProtocol = headers.get("x-forwarded-proto")?.split(",")[0].trim();
  const secure = forwardedProtocol === "https" || Boolean(process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://"));
  return { httpOnly: true, secure };
}
