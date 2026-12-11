import { notFound } from "next/navigation";
import Home from "@/components/home";
import { localizedMetadata } from "@/lib/seo";
import { getSiteSettings } from "@/lib/site-data";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (locale !== "en" && locale !== "ru") notFound();
  const settings = await getSiteSettings();
  const original = localizedMetadata(locale);
  return { ...original, title: settings.siteTitle, description: settings.siteDescription,
    openGraph: { ...original.openGraph, title: settings.siteTitle, description: settings.siteDescription } };
}

export default async function LocalizedPage({ params }: Props) {
  const { locale } = await params;
  if (locale !== "en" && locale !== "ru") notFound();
  return <Home locale={locale} />;
}
