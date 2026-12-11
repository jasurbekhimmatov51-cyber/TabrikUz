import "server-only";
import { templates, type Template, type Locale } from "@/lib/catalog";
import { createServiceClient, createSessionClient } from "@/lib/supabase-server";

export type SiteSettings = {
  premiumPriceUzs: number;
  siteTitle: string;
  siteDescription: string;
  bannerEnabled: boolean;
  bannerText: string;
};

export const defaultSiteSettings: SiteSettings = {
  premiumPriceUzs: 10_000,
  siteTitle: "TabrikUz — Quvonchni ulashing!",
  siteDescription: "Bayramlar uchun shaxsiy tabriknoma yarating va quvonchni ulashing.",
  bannerEnabled: false,
  bannerText: "",
};

export async function getSiteSettings(): Promise<SiteSettings> {
  const service = createServiceClient() ?? await createSessionClient();
  if (!service) return defaultSiteSettings;
  const { data, error } = await service.from("site_settings").select("premium_price_uzs,site_title,site_description,banner_enabled,banner_text").eq("id", true).maybeSingle();
  if (error || !data) return defaultSiteSettings;
  return {
    premiumPriceUzs: data.premium_price_uzs,
    siteTitle: data.site_title,
    siteDescription: data.site_description,
    bannerEnabled: data.banner_enabled,
    bannerText: data.banner_text,
  };
}

type TemplateOverride = {
  id: string;
  name_uz: string;
  category: Template["category"];
  image_url: string | null;
  premium: boolean;
  active: boolean;
};

function localized(text: string): Record<Locale, string> {
  return { uz: text, ru: text, en: text };
}

export async function getSiteTemplates(): Promise<Template[]> {
  const service = createServiceClient() ?? await createSessionClient();
  if (!service) return templates;
  const { data, error } = await service.from("admin_templates")
    .select("id,name_uz,category,image_url,premium,active").order("created_at", { ascending: true });
  if (error || !data) return templates;

  const merged = new Map(templates.map((template) => [template.id, template]));
  for (const row of data as TemplateOverride[]) {
    if (!row.active) {
      merged.delete(row.id);
      continue;
    }
    const original = merged.get(row.id);
    const title = original ? { ...original.title, uz: row.name_uz } : localized(row.name_uz);
    const subtitle = original?.subtitle ?? localized(row.name_uz);
    merged.set(row.id, {
      ...(original ?? { id: row.id, frame: "minimal", palette: "#eccb95" }),
      id: row.id,
      category: row.category,
      image: row.image_url || original?.image || "/art/gift.webp",
      title,
      subtitle,
      premium: row.premium,
    });
  }
  return [...merged.values()];
}
