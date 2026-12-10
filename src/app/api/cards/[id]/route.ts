import { cardError, cardResponse, isCardId, mediaBucket, type CloudCardView, type OpenCloudCard } from "@/lib/cloud-cards";
import { createServiceClient } from "@/lib/supabase-server";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isCardId(id)) return cardError("not_found", 404);
  const service = createServiceClient();
  if (!service) return cardError("unconfigured", 503);
  const { data, error } = await service.from("cloud_cards")
    .select("locale, template_id, recipient, sender, message, opens_at, activity, photo_path, music_path, voice_path")
    .eq("id", id).maybeSingle();
  if (error) return cardError("database_error", 502);
  if (!data) return cardError("not_found", 404);

  const now = Date.now();
  if (data.opens_at && new Date(data.opens_at).getTime() > now) {
    const view: CloudCardView = {
      state: "locked", opensAt: data.opens_at, locale: data.locale, serverTime: new Date(now).toISOString(),
    };
    return cardResponse(view);
  }

  const { data: rows, error: contributionsError } = await service.from("cloud_card_contributions")
    .select("sender, message, created_at").eq("card_id", id).order("id").limit(16);
  if (contributionsError) return cardError("database_error", 502);

  const card: OpenCloudCard = {
    locale: data.locale, templateId: data.template_id, recipient: data.recipient, sender: data.sender,
    message: data.message, opensAt: data.opens_at, activity: data.activity,
    contributions: (rows ?? []).map((row) => ({ sender: row.sender, message: row.message, createdAt: row.created_at })),
  };
  const bucket = service.storage.from(mediaBucket);
  const attachments = [
    ["photoUrl", data.photo_path],
    ["musicUrl", data.music_path],
    ["voiceUrl", data.voice_path],
  ] as const;
  await Promise.all(attachments.map(async ([key, path]) => {
    if (!path) return;
    const { data: asset } = await bucket.createSignedUrl(path, 3600);
    if (asset?.signedUrl) card[key] = asset.signedUrl;
    else card.mediaUnavailable = true;
  }));

  const view: CloudCardView = { state: "open", card };
  return cardResponse(view);
}
