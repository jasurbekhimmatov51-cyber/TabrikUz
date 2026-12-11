import type { Metadata } from "next";
import { headers } from "next/headers";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "@fontsource/manrope/800.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/playfair-display/600-italic.css";
import "./globals.css";
import { TelegramBridge } from "@/components/telegram-bridge";
import { siteOrigin } from "@/lib/seo";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  applicationName: "TabrikUz",
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    yandex: process.env.YANDEX_SITE_VERIFICATION,
  },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const language = (await headers()).get("x-site-language");
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "TabrikUz",
    alternateName: "TabrikUz — Quvonchni ulashing!",
    url: siteOrigin,
    inLanguage: ["uz-Latn-UZ", "ru-RU", "en-US"],
    description: "O‘zbek, rus va ingliz tillarida tabriknoma yaratish, moslash va ulashish platformasi.",
  };
  return (
    <html lang={language === "en" || language === "ru" ? language : "uz"}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
        <TelegramBridge />{children}<Analytics />
      </body>
    </html>
  );
}
