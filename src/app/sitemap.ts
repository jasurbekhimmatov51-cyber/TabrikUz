import type { MetadataRoute } from "next";
import { locales, languagePath } from "@/lib/catalog";
import { siteOrigin } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(locales.map((locale) => [locale, new URL(languagePath(locale), siteOrigin).href]));
  return locales.map((locale) => ({
    url: languages[locale],
    alternates: { languages: { ...languages, "x-default": languages.uz } },
  }));
}
