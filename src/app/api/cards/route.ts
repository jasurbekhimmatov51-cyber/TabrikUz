import { cardError, cardResponse, createCardTokens, inviteHash, mediaBucket, readGreetingInput } from "@/lib/cloud-cards";
import { getSiteTemplates } from "@/lib/site-data";
import { sameOrigin } from "@/lib/request-validation";
import { createServiceClient, createSessionClient, getCurrentUser } from "@/lib/supabase-server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const service = createServiceClient();
  const session = await createSessionClient();
  if (!service || !session) return cardError("unconfigured", 503);
  if (!sameOrigin(request)) return cardError("invalid_request", 400);
  const user = await getCurrentUser(session);
  if (!user || user.is_anonymous) return cardError("sign_in_required", 401);

  const siteTemplates = await getSiteTemplates();
  const input = await readGreetingInput(request, siteTemplates);
  if (!input) return cardError("invalid_request", 400);
  if (siteTemplates.find((template) => template.id === input.templateId)?.premium) {
    const { data: profile, error } = await session.from("profiles")
      .select("is_premium").eq("id", user.id).maybeSingle();
    if (error) return cardError("database_error", 502);
    if (!profile?.is_premium) return cardError("premium_required", 403);
  }

  const { id, inviteToken } = createCardTokens(input.collaborative);
  const uploads = input.media.map((asset) => ({
    ...asset, path: `${id}/${asset.field}.${asset.extension}`,
  }));
  const paths = Object.fromEntries(uploads.map(({ field, path }) => [`${field}_path`, path]));
  const { data, error } = await service.rpc("create_cloud_card", {
    p_card: {
      id, owner_id: user.id, locale: input.locale, template_id: input.templateId,
      recipient: input.recipient, sender: input.sender, message: input.message,
      opens_at: input.opensAt, activity: input.activity,
      invite_hash: inviteToken ? inviteHash(inviteToken) : null,
      ...paths,
    },
  });
  if (error) return cardError("database_error", 502);
  if (data !== true) return cardError("limit_reached", 429);

  if (uploads.length) {
    const bucket = service.storage.from(mediaBucket);
    const results = await Promise.allSettled(uploads.map(({ path, bytes, contentType }) =>
      bucket.upload(path, bytes, { contentType, upsert: false })));
    if (results.some((result) => result.status === "rejected" || result.value.error)) {
      await Promise.allSettled([
        bucket.remove(uploads.map(({ path }) => path)),
        service.from("cloud_cards").delete().eq("id", id).eq("owner_id", user.id),
      ]);
      return cardError("storage_error", 502);
    }
  }

  return cardResponse({ id, inviteToken, opensAt: input.opensAt }, 201);
}
