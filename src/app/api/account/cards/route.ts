import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createSessionClient, getCurrentUser } from "@/lib/supabase-server";
import { identifier, isLocale, optionalText, readJsonObject, sameOrigin } from "@/lib/request-validation";
import { createServiceClient } from "@/lib/supabase-server";
import { getTelegramSession } from "@/lib/telegram-auth";

const cardFields = "id, template_id, occasion, recipient, sender, message, locale, created_at, updated_at";
const cardIdPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function validCardId(value: unknown): value is string {
  return typeof value === "string" && cardIdPattern.test(value);
}

function cardContent(body: Record<string, unknown> | null) {
  const templateId = identifier(body?.templateId);
  const occasion = identifier(body?.occasion);
  const recipient = optionalText(body?.recipient, 80);
  const sender = optionalText(body?.sender, 80);
  const message = optionalText(body?.message, 1000);
  if (!body || !templateId || !occasion || recipient === null || sender === null || !message || !isLocale(body.locale)) {
    return null;
  }
  return { template_id: templateId, occasion, recipient, sender, message, locale: body.locale };
}

async function requireAccount(operation: (client: SupabaseClient, user: User) => Promise<Response>) {
  const client = await createSessionClient();
  if (!client) return Response.json({ error: "storage_unavailable" }, { status: 503 });
  const user = await getCurrentUser(client);
  if (!user) return Response.json({ error: "sign_in_required" }, { status: 401 });
  return operation(client, user);
}

export async function GET() {
  const telegram = await getTelegramSession();
  if (telegram) {
    const service = createServiceClient();
    if (!service) return Response.json({ error: "storage_unavailable" }, { status: 503 });
    const { data, error } = await service.from("telegram_saved_cards").select(cardFields)
      .eq("telegram_id", telegram.telegram_id).order("updated_at", { ascending: false }).limit(100);
    if (error) return Response.json({ error: "storage_error" }, { status: 502 });
    return Response.json({ cards: data }, { headers: { "Cache-Control": "private, no-store" } });
  }
  return requireAccount(async (client) => {
    const { data, error } = await client.from("saved_cards")
      .select(cardFields)
      .order("updated_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(100);
    if (error) return Response.json({ error: "storage_error" }, { status: 502 });
    return Response.json({ cards: data }, { headers: { "Cache-Control": "private, no-store" } });
  });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "forbidden" }, { status: 403 });
  const content = cardContent(await readJsonObject(request));
  if (!content) return Response.json({ error: "invalid_card" }, { status: 400 });

  const telegram = await getTelegramSession();
  if (telegram) {
    const service = createServiceClient();
    if (!service) return Response.json({ error: "storage_unavailable" }, { status: 503 });
    const { data, error } = await service.from("telegram_saved_cards").insert({ telegram_id: telegram.telegram_id, ...content })
      .select(cardFields).single();
    if (error) return Response.json({ error: "storage_error" }, { status: 502 });
    return Response.json({ card: data }, { status: 201 });
  }

  return requireAccount(async (client, user) => {
    const { data, error } = await client.from("saved_cards")
      .insert({ user_id: user.id, ...content })
      .select(cardFields).single();
    if (error) return Response.json({ error: "storage_error" }, { status: 502 });
    return Response.json({ card: data }, { status: 201 });
  });
}

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "forbidden" }, { status: 403 });
  const body = await readJsonObject(request);
  const id = body?.id;
  const content = cardContent(body);
  if (!validCardId(id) || !content) return Response.json({ error: "invalid_card" }, { status: 400 });

  const telegram = await getTelegramSession();
  if (telegram) {
    const service = createServiceClient();
    if (!service) return Response.json({ error: "storage_unavailable" }, { status: 503 });
    const { data, error } = await service.from("telegram_saved_cards").update({ ...content, updated_at: new Date().toISOString() })
      .eq("id", id).eq("telegram_id", telegram.telegram_id).select(cardFields).maybeSingle();
    if (error) return Response.json({ error: "storage_error" }, { status: 502 });
    if (!data) return Response.json({ error: "card_not_found" }, { status: 404 });
    return Response.json({ card: data }, { headers: { "Cache-Control": "private, no-store" } });
  }

  return requireAccount(async (client, user) => {
    const { data, error } = await client.from("saved_cards")
      .update(content)
      .eq("id", id)
      .eq("user_id", user.id)
      .select(cardFields)
      .maybeSingle();
    if (error) return Response.json({ error: "storage_error" }, { status: 502 });
    if (!data) return Response.json({ error: "card_not_found" }, { status: 404 });
    return Response.json({ card: data }, { headers: { "Cache-Control": "private, no-store" } });
  });
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "forbidden" }, { status: 403 });
  const id = new URL(request.url).searchParams.get("id");
  if (!validCardId(id)) {
    return Response.json({ error: "invalid_card" }, { status: 400 });
  }

  const telegram = await getTelegramSession();
  if (telegram) {
    const service = createServiceClient();
    if (!service) return Response.json({ error: "storage_unavailable" }, { status: 503 });
    const { error, count } = await service.from("telegram_saved_cards").delete({ count: "exact" })
      .eq("id", id).eq("telegram_id", telegram.telegram_id);
    if (error) return Response.json({ error: "storage_error" }, { status: 502 });
    return count ? new Response(null, { status: 204 }) : Response.json({ error: "card_not_found" }, { status: 404 });
  }

  return requireAccount(async (client) => {
    const { error, count } = await client.from("saved_cards").delete({ count: "exact" }).eq("id", id);
    if (error) return Response.json({ error: "storage_error" }, { status: 502 });
    return count ? new Response(null, { status: 204 }) : Response.json({ error: "card_not_found" }, { status: 404 });
  });
}
