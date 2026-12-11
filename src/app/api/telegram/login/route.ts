import { NextResponse } from "next/server";
import { readJsonObject, sameOrigin } from "@/lib/request-validation";
import { createTelegramSession, validateTelegramWidget } from "@/lib/telegram-auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await readJsonObject(request);
  if (!body) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const payload: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(body)) {
    if (typeof value !== "string" && typeof value !== "number") return NextResponse.json({ error: "invalid_request" }, { status: 400 });
    payload[key] = String(value);
  }
  const profile = validateTelegramWidget(payload);
  if (!profile) return NextResponse.json({ error: "invalid_telegram_auth" }, { status: 401 });
  const ok = await createTelegramSession(profile);
  if (!ok) return NextResponse.json({ error: "storage_unavailable" }, { status: 503 });
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
