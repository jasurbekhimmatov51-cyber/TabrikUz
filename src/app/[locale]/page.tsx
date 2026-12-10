import { notFound } from "next/navigation";
import Home from "@/components/home";
import { localizedMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (locale !== "en" && locale !== "ru") notFound();
  return localizedMetadata(locale);
}

export default async function LocalizedPage({ params }: Props) {
  const { locale } = await params;
  if (locale !== "en" && locale !== "ru") notFound();
  return <Home locale={locale} />;
}
