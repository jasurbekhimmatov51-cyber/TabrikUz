import "server-only";

import Stripe from "stripe";
import { hasSupabase, hasSupabaseService } from "@/lib/supabase-server";

export const PREMIUM_PURPOSE = "tabrikuz_premium";

export function stripeConfig() {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const priceId = process.env.STRIPE_PREMIUM_PRICE_ID;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  if (
    !secretKey ||
    !/^(sk|rk)_(test|live)_/.test(secretKey) ||
    !webhookSecret?.startsWith("whsec_") ||
    !priceId?.startsWith("price_") ||
    !siteUrl ||
    !hasSupabase() ||
    !hasSupabaseService()
  ) {
    return null;
  }

  try {
    const site = new URL(siteUrl);
    const localHttp =
      site.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(site.hostname);
    if ((site.protocol !== "https:" && !localHttp) || site.username || site.password) {
      return null;
    }
    return { secretKey, webhookSecret, priceId, siteUrl: site.origin };
  } catch {
    return null;
  }
}

export function billingConfigured() {
  return stripeConfig() !== null;
}

export function createStripe(secretKey: string) {
  return new Stripe(secretKey, { maxNetworkRetries: 2, timeout: 15_000 });
}
