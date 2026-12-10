import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { createServiceClient } from "@/lib/supabase-server";
import { createStripe, PREMIUM_PURPOSE, stripeConfig } from "@/lib/stripe";

export const runtime = "nodejs";

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const config = stripeConfig();
  const supabase = createServiceClient();
  if (!config || !supabase) {
    return NextResponse.json({ error: "unconfigured" }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    const payload = await request.text();
    event = createStripe(config.secretKey).webhooks.constructEvent(
      payload,
      signature,
      config.webhookSecret,
    );
  } catch {
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  }

  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const session = event.data.object;
    if (session.metadata?.purpose === PREMIUM_PURPOSE && session.payment_status === "paid") {
      const userId = session.metadata.user_id;
      const amount = session.amount_total;
      const currency = session.currency;
      if (
        session.mode !== "payment" ||
        !userId ||
        !uuid.test(userId) ||
        session.client_reference_id !== userId ||
        !session.id.startsWith("cs_") ||
        typeof amount !== "number" ||
        !Number.isInteger(amount) ||
        amount <= 0 ||
        !currency ||
        !/^[a-z]{3}$/.test(currency)
      ) {
        return NextResponse.json({ error: "invalid_session" }, { status: 400 });
      }

      const { error } = await supabase.rpc("grant_stripe_premium", {
        p_user_id: userId,
        p_session_id: session.id,
        p_amount: amount,
        p_currency: currency,
      });
      if (error) {
        console.error("Stripe entitlement update failed", error.code);
        return NextResponse.json({ error: "fulfillment_failed" }, { status: 503 });
      }
    }
  }

  return NextResponse.json({ received: true });
}
