import { adminFailure, adminJson, requireAdmin } from "@/lib/admin-api";
import { mediaBucket } from "@/lib/cloud-cards";

export async function GET(request: Request) {
  const context = await requireAdmin(request);
  if ("error" in context) return context.error;
  try {
    const { data, error } = await context.service.from("cloud_cards")
      .select("id,template_id,recipient,sender,message,created_at,shared_at,photo_path,music_path,voice_path")
      .order("created_at", { ascending: false }).limit(200);
    if (error) return adminFailure(error);
    return adminJson({ greetings: (data ?? []).map(({ photo_path, music_path, voice_path, ...card }) => card) });
  } catch (error) { return adminFailure(error); }
}

export async function DELETE(request: Request) {
  const context = await requireAdmin(request, true);
  if ("error" in context) return context.error;
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !/^[A-Za-z0-9_-]{22}$/.test(id)) return adminJson({ error: "invalid_greeting" }, 400);
  try {
    const { data, error: lookupError } = await context.service.from("cloud_cards")
      .select("id,photo_path,music_path,voice_path").eq("id", id).maybeSingle();
    if (lookupError) return adminFailure(lookupError);
    if (!data) return adminJson({ error: "greeting_not_found" }, 404);
    const paths = [data.photo_path, data.music_path, data.voice_path].filter((value): value is string => Boolean(value));
    if (paths.length) await context.service.storage.from(mediaBucket).remove(paths);
    const { error } = await context.service.from("cloud_cards").delete().eq("id", id);
    if (error) return adminFailure(error);
    return adminJson({ ok: true });
  } catch (error) { return adminFailure(error); }
}
