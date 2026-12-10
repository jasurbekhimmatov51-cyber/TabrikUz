export const SUPPORTED_LOCALES = ["uz", "ru", "en"] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export function isLocale(value: unknown): value is SupportedLocale {
  return value === "uz" || value === "ru" || value === "en";
}

export function identifier(value: unknown) {
  return typeof value === "string" && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(value) ? value : null;
}

export function optionalText(value: unknown, max: number) {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string" || value.length > max) return null;
  return value.trim();
}

export async function readJsonObject(request: Request): Promise<Record<string, unknown> | null> {
  const length = Number(request.headers.get("content-length"));
  if (length > 12000 || !request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return null;
  try {
    const text = await request.text();
    if (text.length > 12000) return null;
    const value: unknown = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

export function safeNext(value: string | null, fallback = "/") {
  if (!value?.startsWith("/") || value.startsWith("//") || value.includes("\\") || /[\u0000-\u001f]/.test(value)) return fallback;
  const url = new URL(value, "https://tabrikuz.invalid");
  if (url.origin !== "https://tabrikuz.invalid" || url.pathname.startsWith("//")) return fallback;
  return `${url.pathname}${url.search}${url.hash}`;
}

export function siteOrigin(request: Request) {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (site) {
    try {
      const url = new URL(site);
      if (url.protocol === "https:" || url.protocol === "http:") return url.origin;
    } catch { /* Allow the request origin when the site URL is unavailable. */ }
  }
  return new URL(request.url).origin;
}

export function sameOrigin(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site === "cross-site") return false;
  if (site === "same-origin") return true;
  const origin = request.headers.get("origin");
  return !origin || origin === siteOrigin(request) || origin === new URL(request.url).origin;
}
