import type { Metadata } from "next";
import { languagePath, type Locale } from "./catalog";

export const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  (process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`) ||
  "http://localhost:3000";

const titles = {
  uz: "TabrikUz — Quvonchni ulashing!",
  ru: "TabrikUz — Делитесь радостью!",
  en: "TabrikUz — Share the joy!",
};
const descriptions = {
  uz: "Tug‘ilgan kun, to‘y, Navro‘z, Hayit va boshqa bayramlar uchun shaxsiy tabrik yarating. Rasm, video yoki havola orqali ulashing.",
  ru: "Создавайте персональные открытки для дня рождения, свадьбы, Навруза, Ида и других праздников. Делитесь ссылкой, фото или видео.",
  en: "Make personal greeting cards for birthdays, weddings, Nowruz, Eid, and more. Share them as a link, image, or video.",
};
const openGraphLocales = { uz: "uz_UZ", ru: "ru_RU", en: "en_US" } as const;

export function localizedMetadata(locale: Locale): Metadata {
  const url = languagePath(locale);
  return {
    title: titles[locale],
    description: descriptions[locale],
    alternates: { canonical: url, languages: { uz: "/", ru: "/ru", en: "/en", "x-default": "/" } },
    openGraph: {
      type: "website", url, siteName: "TabrikUz", title: titles[locale], description: descriptions[locale],
      locale: openGraphLocales[locale],
      alternateLocale: Object.entries(openGraphLocales).filter(([key]) => key !== locale).map(([, value]) => value),
      images: [{ url: "/art/gift.webp", width: 1320, height: 880, alt: "TabrikUz" }],
    },
    twitter: { card: "summary_large_image", title: titles[locale], description: descriptions[locale], images: ["/art/gift.webp"] },
  };
}
