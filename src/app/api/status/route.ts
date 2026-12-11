import { preferredProvider } from "@/lib/greeting-provider";
import { billingConfigured } from "@/lib/payme";
import { hasGoogleAuth, hasPasswordAuth, hasPasswordSignup, hasSupabase, hasSupabaseService } from "@/lib/supabase-server";
import { telegramPremiumSupportConfigured } from "@/lib/telegram-premium";
import { isTelegramLoginConfigured } from "@/lib/telegram-auth";

export async function GET() {
  return Response.json({
    supabase: hasSupabase(),
    google: await hasGoogleAuth(),
    passwordAuth: hasPasswordAuth(),
    passwordSignup: hasPasswordSignup(),
    analytics: hasSupabaseService(),
    ai: preferredProvider(),
    billing: billingConfigured(),
    telegramSupport: telegramPremiumSupportConfigured(),
    telegramLogin: isTelegramLoginConfigured(),
  }, { headers: { "Cache-Control": "no-store" } });
}
