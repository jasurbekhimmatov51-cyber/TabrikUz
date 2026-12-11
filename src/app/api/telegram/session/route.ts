import { NextResponse } from "next/server";
import { readJsonObject, sameOrigin } from "@/lib/request-validation";
import { createTelegramSession, validateTelegramMiniApp } from "@/lib/telegram-auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await readJsonObject(request);
  if (typeof body?.initData !== "string" || body.initData.length > 8192) return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  const profile = validateTelegramMiniApp(body.initData);
  if (!profile) return NextResponse.json({ error: "invalid_telegram_auth" }, { status: 401 });
  const ok = await createTelegramSession(profile);
  if (!ok) return NextResponse.json({ error: "storage_unavailable" }, { status: 503 });
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
