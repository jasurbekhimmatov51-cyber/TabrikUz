import "server-only";

import { timingSafeEqual } from "node:crypto";
import { hasSupabase, hasSupabaseService } from "@/lib/supabase-server";

export const PAYME_PREMIUM_AMOUNT = 1_000_000; // UZS 10,000 expressed in tiyin.

export function paymeConfig() {
  const merchantId = process.env.PAYME_MERCHANT_ID?.trim();
  const secretKey = process.env.PAYME_SECRET_KEY;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const mode = process.env.PAYME_ENV?.trim().toLowerCase();

  if (
    !merchantId || !/^[A-Za-z0-9_-]{4,128}$/.test(merchantId) ||
    !secretKey || secretKey.trim().length < 8 ||
    (mode !== "test" && mode !== "live") ||
    !siteUrl || !hasSupabase() || !hasSupabaseService()
  ) return null;

  try {
    const site = new URL(siteUrl);
    const localHttp = site.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(site.hostname);
    if ((site.protocol !== "https:" && !localHttp) || site.username || site.password) return null;
    return {
      merchantId,
      secretKey,
      siteUrl: site.origin,
      checkoutOrigin: mode === "test" ? "https://test.paycom.uz" : "https://checkout.paycom.uz",
    };
  } catch {
    return null;
  }
}

export function billingConfigured() {
  return paymeConfig() !== null;
}

export function paymeAuthorizationMatches(header: string | null, secretKey: string) {
  if (!header?.startsWith("Basic ")) return false;
  try {
    const decoded = Buffer.from(header.slice(6).trim(), "base64").toString("utf8");
    const separator = decoded.indexOf(":");
    if (separator < 1 || decoded.slice(0, separator).toLowerCase() !== "paycom") return false;
    const supplied = Buffer.from(decoded.slice(separator + 1));
    const expected = Buffer.from(secretKey);
    return supplied.length === expected.length && timingSafeEqual(supplied, expected);
  } catch {
    return false;
  }
}
