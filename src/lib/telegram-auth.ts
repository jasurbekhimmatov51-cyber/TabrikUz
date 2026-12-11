import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { createServiceClient, hasSupabaseService } from "@/lib/supabase-server";

export const telegramSessionCookie = "tabrikuz_telegram_session";
const sessionDays = 30;

export type TelegramProfile = {
  telegram_id: string;
  username: string | null;
  first_name: string;
  last_name: string | null;
  photo_url: string | null;
  is_premium: boolean;
};

export function isTelegramLoginConfigured() {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME && hasSupabaseService());
}

function validTelegramId(value: unknown): string | null {
  const id = typeof value === "number" && Number.isSafeInteger(value) ? String(value)
    : typeof value === "string" ? value : "";
  return /^[1-9][0-9]{0,19}$/.test(id) ? id : null;
}

function validShortText(value: unknown, max: number) {
  return typeof value === "string" && value.length > 0 && value.length <= max && !/[\u0000-\u001f\u007f]/.test(value)
    ? value.trim() || null : null;
}

function validPhotoUrl(value: unknown) {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === "t.me" || url.hostname.endsWith(".telegram.org")) ? url.href : null;
  } catch { return null; }
}

function profileFromTelegramUser(user: Record<string, unknown>) {
  const telegramId = validTelegramId(user.id);
  const firstName = validShortText(user.first_name, 80);
  if (!telegramId || !firstName) return null;
  return {
    telegram_id: telegramId,
    username: validShortText(user.username, 32),
    first_name: firstName,
    last_name: validShortText(user.last_name, 80),
    photo_url: validPhotoUrl(user.photo_url),
    updated_at: new Date().toISOString(),
  };
}

export function validateTelegramWidget(payload: Record<string, unknown>, now = Math.floor(Date.now() / 1000)) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !/^\d+:[A-Za-z0-9_-]{20,}$/.test(token)) return null;
  const allowed = new Set(["id", "first_name", "last_name", "username", "photo_url", "auth_date", "hash"]);
  if (Object.keys(payload).some((key) => !allowed.has(key))) return null;
  const hash = payload.hash;
  const authDate = typeof payload.auth_date === "string" ? payload.auth_date : "";
  if (typeof hash !== "string" || !/^[a-f0-9]{64}$/i.test(hash) || !/^\d{1,12}$/.test(authDate)) return null;
  const age = now - Number(authDate);
  if (age < -60 || age > 3600) return null;
  const dataCheckString = Object.entries(payload).filter(([key]) => key !== "hash")
    .sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}=${String(value)}`).join("\n");
  const secret = createHash("sha256").update(token).digest();
  const expected = createHmac("sha256", secret).update(dataCheckString).digest();
  const supplied = Buffer.from(hash, "hex");
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return null;

  return profileFromTelegramUser(payload);
}

export function validateTelegramMiniApp(initData: string, now = Math.floor(Date.now() / 1000)) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !/^\d+:[A-Za-z0-9_-]{20,}$/.test(token) || !initData || initData.length > 8192) return null;
  const params = new URLSearchParams(initData);
  const entries = [...params];
  if (new Set(params.keys()).size !== entries.length) return null;
  const hash = params.get("hash");
  const authDate = params.get("auth_date");
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash) || !authDate || !/^\d{1,12}$/.test(authDate)) return null;
  const age = now - Number(authDate);
  if (age < -60 || age > 3600) return null;
  const check = entries.filter(([key]) => key !== "hash").sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const expected = createHmac("sha256", secret).update(check).digest();
  const supplied = Buffer.from(hash, "hex");
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return null;
  try {
    const user = JSON.parse(params.get("user") ?? "null") as Record<string, unknown> | null;
    return user ? profileFromTelegramUser(user) : null;
  } catch { return null; }
}

export async function createTelegramSession(profile: Omit<TelegramProfile, "is_premium"> & { updated_at?: string }) {
  const service = createServiceClient();
  if (!service) return false;
  const { error: userError } = await service.from("telegram_users").upsert(profile, { onConflict: "telegram_id" });
  if (userError) return false;
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + sessionDays * 86_400_000).toISOString();
  await service.from("telegram_sessions").delete().lt("expires_at", new Date().toISOString());
  const { error } = await service.from("telegram_sessions").insert({ token_hash: tokenHash, telegram_id: profile.telegram_id, expires_at: expiresAt });
  if (error) return false;
  const store = await cookies();
  store.set(telegramSessionCookie, rawToken, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/",
    maxAge: sessionDays * 86_400, priority: "high",
  });
  return true;
}

export async function getTelegramSession() {
  const service = createServiceClient();
  if (!service) return null;
  const store = await cookies();
  const rawToken = store.get(telegramSessionCookie)?.value;
  if (!rawToken || !/^[A-Za-z0-9_-]{40,64}$/.test(rawToken)) return null;
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const { data, error } = await service.from("telegram_sessions")
    .select("expires_at,telegram_users(telegram_id,username,first_name,last_name,photo_url,is_premium)")
    .eq("token_hash", tokenHash).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (error || !data) return null;
  const profile = Array.isArray(data.telegram_users) ? data.telegram_users[0] : data.telegram_users;
  return profile ? profile as TelegramProfile : null;
}

export async function clearTelegramSession() {
  const service = createServiceClient();
  const store = await cookies();
  const rawToken = store.get(telegramSessionCookie)?.value;
  if (service && rawToken && /^[A-Za-z0-9_-]{40,64}$/.test(rawToken)) {
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    await service.from("telegram_sessions").delete().eq("token_hash", tokenHash);
  }
  store.delete(telegramSessionCookie);
}
