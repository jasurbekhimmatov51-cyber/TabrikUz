import "server-only";
import type { AuthError } from "@supabase/supabase-js";

const MAX_REQUEST_BYTES = 4096;
const rateLimitCodes = new Set(["over_request_rate_limit", "over_email_send_rate_limit"]);

async function readBody(request: Request): Promise<unknown> {
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json" || !request.body || Number(request.headers.get("content-length")) > MAX_REQUEST_BYTES) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(text + decoder.decode());
      size += value.byteLength;
      if (size > MAX_REQUEST_BYTES) return null;
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export async function readPasswordRequest(request: Request, signup = false) {
  const body = await readBody(request);
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const { email, password, name } = body as Record<string, unknown>;
  if (typeof email !== "string" || typeof password !== "string") return null;

  const address = email.trim();
  if (address.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return null;
  if (!password || new TextEncoder().encode(password).byteLength > (signup ? 72 : 128)) return null;
  if (signup && ([...password].length < 8 || !password.trim())) return null;
  if (signup && name !== undefined && (typeof name !== "string" || !name.trim() || name.trim().length > 80)) return null;

  return { email: address, password, name: typeof name === "string" ? name.trim() : undefined };
}

export function authResponse(payload: object, status = 200) {
  return Response.json(payload, { status, headers: { "Cache-Control": "private, no-store" } });
}

export function passwordAuthError(error: AuthError, signup = false) {
  if (error.status === 429 || (error.code && rateLimitCodes.has(error.code))) {
    return authResponse({ error: "rate_limited" }, 429);
  }
  if (error.code === "email_provider_disabled" || error.code === "signup_disabled" || !error.status || error.status >= 500) {
    return authResponse({ error: "auth_unavailable" }, 503);
  }
  if (signup) return authResponse({ error: "invalid_input" }, 400);
  if (error.code === "email_not_confirmed") return authResponse({ error: "confirmation_required" }, 403);
  return authResponse({ error: "invalid_credentials" }, 401);
}
