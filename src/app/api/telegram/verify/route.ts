import { NextResponse } from "next/server";
import { readJsonObject, sameOrigin } from "@/lib/request-validation";
import { verifyTelegramInitData } from "@/lib/telegram";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    return NextResponse.json({ verified: false, error: "unconfigured" }, { status: 503 });
  }

  const body = sameOrigin(request) ? await readJsonObject(request) : null;
  if (typeof body?.initData !== "string" || body.initData.length > 8192) {
    return NextResponse.json({ verified: false, error: "invalid_request" }, { status: 400 });
  }

  if (!verifyTelegramInitData(body.initData, token)) {
    return NextResponse.json({ verified: false, error: "invalid_launch_data" }, { status: 401 });
  }

  return NextResponse.json({ verified: true });
}
