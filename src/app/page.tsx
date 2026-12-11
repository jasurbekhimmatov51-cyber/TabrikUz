import Home from "@/components/home";
import { localizedMetadata } from "@/lib/seo";
import { getSiteSettings } from "@/lib/site-data";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const settings = await getSiteSettings();
  const original = localizedMetadata("uz");
  return { ...original, title: settings.siteTitle, description: settings.siteDescription,
    openGraph: { ...original.openGraph, title: settings.siteTitle, description: settings.siteDescription } };
}

export default function Page() {
  return <Home locale="uz" />;
}
