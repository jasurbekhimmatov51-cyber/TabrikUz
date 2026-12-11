import { adminFailure, adminJson, requireAdmin } from "@/lib/admin-api";
import { readJsonObject } from "@/lib/request-validation";

export async function GET(request: Request) {
  const context = await requireAdmin(request);
  if ("error" in context) return context.error;
  try {
    const { data, error } = await context.service.from("site_settings")
      .select("premium_price_uzs,site_title,site_description,banner_enabled,banner_text,updated_at").eq("id", true).maybeSingle();
    if (error) return adminFailure(error);
    return adminJson(data);
  } catch (error) { return adminFailure(error); }
}

export async function PATCH(request: Request) {
  const context = await requireAdmin(request, true);
  if ("error" in context) return context.error;
  const body = await readJsonObject(request);
  if (!body) return adminJson({ error: "invalid_settings" }, 400);
  const price = body.premiumPriceUzs;
  const title = body.siteTitle;
  const description = body.siteDescription;
  const bannerEnabled = body.bannerEnabled;
  const bannerText = body.bannerText;
  if (!Number.isInteger(price) || Number(price) < 1000 || Number(price) > 10_000_000 ||
    typeof title !== "string" || title.trim().length < 2 || title.length > 100 ||
    typeof description !== "string" || description.trim().length < 10 || description.length > 300 ||
    typeof bannerEnabled !== "boolean" || typeof bannerText !== "string" || bannerText.length > 180) {
    return adminJson({ error: "invalid_settings" }, 400);
  }
  try {
    const { data, error } = await context.service.from("site_settings").upsert({
      id: true,
      premium_price_uzs: price,
      site_title: title.trim(),
      site_description: description.trim(),
      banner_enabled: bannerEnabled,
      banner_text: bannerText.trim(),
      updated_at: new Date().toISOString(),
    }).select("premium_price_uzs,site_title,site_description,banner_enabled,banner_text,updated_at").single();
    if (error) return adminFailure(error);
    return adminJson(data);
  } catch (error) { return adminFailure(error); }
}
