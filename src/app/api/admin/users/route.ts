import { adminFailure, adminJson, requireAdmin } from "@/lib/admin-api";
import { readJsonObject } from "@/lib/request-validation";

const userId = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  const context = await requireAdmin(request);
  if ("error" in context) return context.error;
  try {
    const { data, error } = await context.service.rpc("tabrikuz_admin_users");
    if (error) return adminFailure(error);
    return adminJson({ users: data ?? [] });
  } catch (error) { return adminFailure(error); }
}

export async function PATCH(request: Request) {
  const context = await requireAdmin(request, true);
  if ("error" in context) return context.error;
  const body = await readJsonObject(request);
  if (typeof body?.id !== "string" || !userId.test(body.id) || typeof body.premium !== "boolean") return adminJson({ error: "invalid_user" }, 400);
  try {
    const { error } = await context.service.from("profiles").upsert({ id: body.id, is_premium: body.premium }, { onConflict: "id" });
    if (error) return adminFailure(error);
    return adminJson({ ok: true });
  } catch (error) { return adminFailure(error); }
}
