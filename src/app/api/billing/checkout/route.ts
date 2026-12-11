import { NextResponse } from "next/server";
import { isLocale, readJsonObject, sameOrigin } from "@/lib/request-validation";
import { paymeConfig } from "@/lib/payme";
import { getSiteSettings } from "@/lib/site-data";
import { createServiceClient, createSessionClient, getCurrentUser } from "@/lib/supabase-server";

export const runtime = "nodejs";

function error(code: string, status: number) {
  return NextResponse.json({ error: code }, { status });
}

export async function POST(request: Request) {
  const config = paymeConfig();
  if (!config) return error("unconfigured", 503);
  if (!sameOrigin(request)) return error("invalid_request", 400);

  const body = await readJsonObject(request);
  if (!body) return error("invalid_request", 400);

  const { locale, telegram } = body;
  if (locale !== undefined && !isLocale(locale)) return error("invalid_request", 400);
  if (telegram === true) return error("telegram_checkout_unavailable", 403);

  const session = await createSessionClient();
  if (!session) return error("unconfigured", 503);
  const user = await getCurrentUser(session);
  if (!user) return error("sign_in_required", 401);

  const { data: profile, error: profileError } = await session
    .from("profiles")
    .select("is_premium")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) return error("checkout_failed", 502);
  if (profile?.is_premium) return error("already_premium", 409);

  const amount = (await getSiteSettings()).premiumPriceUzs * 100;

  const service = createServiceClient();
  if (!service) return error("unconfigured", 503);
  const { data: order, error: orderError } = await service
    .from("payme_orders")
    .insert({ user_id: user.id, amount })
    .select("id")
    .single();
  if (orderError || !order) {
    console.error("Payme order creation failed", orderError?.code ?? "no_order");
    return error("checkout_failed", 502);
  }

  const path = locale === "ru" || locale === "en" ? `/${locale}` : "/";
  const returnUrl = new URL(path, config.siteUrl);
  returnUrl.searchParams.set("payment", "success");
  const localeTag = locale === "ru" ? "ru" : "uz";
  const payload = `m=${config.merchantId};ac.order_id=${order.id};a=${amount};l=${localeTag};c=${returnUrl.href}`;
  const token = encodeURIComponent(Buffer.from(payload, "utf8").toString("base64"));
  const url = `${config.checkoutOrigin}/${token}`;
  return NextResponse.json({ url });
}
