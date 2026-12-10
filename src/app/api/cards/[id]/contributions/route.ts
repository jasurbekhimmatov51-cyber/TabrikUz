import { cardError, cardResponse, inviteHash, isCardId, isInviteToken } from "@/lib/cloud-cards";
import { optionalText, readJsonObject, sameOrigin } from "@/lib/request-validation";
import { createServiceClient } from "@/lib/supabase-server";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isCardId(id) || !sameOrigin(request)) return cardError("invalid_request", 400);
  const service = createServiceClient();
  if (!service) return cardError("unconfigured", 503);
  const input = await readJsonObject(request);
  if (!input || !isInviteToken(input.inviteToken)) return cardError("invalid_invite", 403);
  const sender = optionalText(input.sender, 80);
  const message = optionalText(input.message, 500);
  if (!sender || !message) return cardError("invalid_request", 400);

  const { data, error } = await service.rpc("append_cloud_card_contribution", {
    p_card_id: id,
    p_invite_hash: inviteHash(input.inviteToken),
    p_sender: sender,
    p_message: message,
  });
  if (error) return cardError("database_error", 502);
  if (data === "invalid_invite") return cardError("invalid_invite", 403);
  if (data === "closed") return cardError("closed", 409);
  if (data === "limit_reached") return cardError("limit_reached", 429);
  return data === "added" ? cardResponse({ ok: true }, 201) : cardError("database_error", 502);
}
