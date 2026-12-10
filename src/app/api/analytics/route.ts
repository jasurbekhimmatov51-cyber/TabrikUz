import { isActivityEvent } from "@/lib/account-activity";
import { identifier, isLocale, readJsonObject, sameOrigin } from "@/lib/request-validation";
import { createServiceClient, getCurrentUser } from "@/lib/supabase-server";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "forbidden" }, { status: 403 });
  const body = await readJsonObject(request);
  const event = body?.event;
  if (!body || (event !== "page_view" && !isActivityEvent(event))) {
    return Response.json({ error: "invalid_event" }, { status: 400 });
  }

  const locale = body.locale === undefined ? null : body.locale;
  const category = body.category === undefined ? null : identifier(body.category);
  if ((locale !== null && !isLocale(locale)) || (body.category !== undefined && !category)) {
    return Response.json({ error: "invalid_event" }, { status: 400 });
  }
  const service = createServiceClient();
  if (!service) return Response.json({ recorded: false, reason: "analytics_unavailable" }, { status: 503 });

  const recordHistory = async () => {
    const user = await getCurrentUser();
    if (!user || user.is_anonymous) return "signed_out";
    const { error } = await service.rpc("record_account_activity", {
      p_user_id: user.id,
      p_event: event,
      p_locale: locale,
      p_category: category,
    });
    return error ? "failed" : "recorded";
  };

  if (event === "card_saved") {
    const history = await recordHistory().catch(() => "failed");
    if (history === "signed_out") return Response.json({ recorded: false, reason: "sign_in_required" }, { status: 401 });
    if (history === "failed") return Response.json({ recorded: false, reason: "activity_unavailable" }, { status: 502 });
    return Response.json({ recorded: true }, { status: 201 });
  }

  const [aggregate, history] = await Promise.all([
    service.rpc("record_analytics_event", {
      p_event: event,
      p_locale: locale ?? "",
      p_category: category ?? "",
    }),
    event === "page_view" ? null : recordHistory().catch(() => "failed"),
  ]);
  if (aggregate.error) return Response.json({ recorded: false, reason: "analytics_error" }, { status: 502 });
  return Response.json(history === "failed" ? { recorded: true, accountRecorded: false } : { recorded: true }, { status: 201 });
}
