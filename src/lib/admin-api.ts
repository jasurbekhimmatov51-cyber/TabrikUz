import { NextResponse } from "next/server";
import { createServiceClient, createSessionClient, getCurrentUser, isAdmin } from "@/lib/supabase-server";
import { sameOrigin } from "@/lib/request-validation";

export async function requireAdmin(request: Request, mutation = false) {
  if (mutation && !sameOrigin(request)) {
    return { error: NextResponse.json({ error: "forbidden" }, { status: 403 }) } as const;
  }
  const session = await createSessionClient();
  const user = await getCurrentUser(session);
  if (!user) return { error: NextResponse.json({ error: "sign_in_required" }, { status: 401 }) } as const;
  if (!isAdmin(user)) return { error: NextResponse.json({ error: "admin_required" }, { status: 403 }) } as const;
  const service = createServiceClient() ?? session;
  if (!service) return { error: NextResponse.json({ error: "admin_service_unavailable" }, { status: 503 }) } as const;
  return { service, user } as const;
}

export function adminFailure(error: unknown) {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "unknown";
  console.error("Admin operation failed", code);
  return NextResponse.json({ error: "admin_operation_failed" }, { status: 502, headers: { "Cache-Control": "no-store" } });
}

export function adminJson(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}
