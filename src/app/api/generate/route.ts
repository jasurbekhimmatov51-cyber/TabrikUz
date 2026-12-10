import { isTone, templateGreeting } from "@/lib/greeting-generation";
import { preferredProvider, providerGreeting } from "@/lib/greeting-provider";
import { identifier, isLocale, optionalText, readJsonObject, sameOrigin } from "@/lib/request-validation";
import { createServiceClient } from "@/lib/supabase-server";

let minute = -1;
let requests = 0;

async function withinProviderBudget() {
  const now = Math.floor(Date.now() / 60000);
  if (minute !== now) {
    minute = now;
    requests = 0;
  }
  if (requests >= 20) return false;
  requests += 1;

  const service = createServiceClient();
  if (!service) return true;
  const { data, error } = await service.rpc("take_generation_slot");
  return !error && data === true;
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "forbidden" }, { status: 403 });
  const body = await readJsonObject(request);
  const occasion = identifier(body?.occasion);
  const recipient = optionalText(body?.recipient, 80);
  const locale = body?.locale;
  const tone = body?.tone ?? "warm";
  if (!occasion || recipient === null || !isLocale(locale) || !isTone(tone)) {
    return Response.json({ error: "invalid_greeting" }, { status: 400 });
  }

  const input = { occasion, recipient, locale, tone };
  if (preferredProvider() === "template") {
    return Response.json({ text: templateGreeting(input), source: "template" });
  }

  let reason = "rate_limited";
  if (await withinProviderBudget()) {
    const generated = await providerGreeting(input);
    if (generated) return Response.json(generated);
    reason = "provider_unavailable";
  }

  return Response.json({ text: templateGreeting(input), source: "template", reason });
}
