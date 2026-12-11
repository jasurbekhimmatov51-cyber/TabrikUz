import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isCardId } from "@/lib/cloud-cards";
import { templates, type Locale } from "@/lib/catalog";
import { siteOrigin } from "@/lib/seo";
import { createServiceClient } from "@/lib/supabase-server";
import { CloudReceiver } from "./shared-greeting";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const fallbackTitle = "Sizga maxsus tabrik keldi! | TabrikUz";
  const fallbackDescription = "Siz uchun yaratilgan tabrikni oching va yaqinlaringiz bilan quvonch ulashing.";
  const service = isCardId(id) ? createServiceClient() : null;
  const { data } = service
    ? await service.from("cloud_cards").select("locale, template_id, recipient, message, opens_at").eq("id", id).maybeSingle()
    : { data: null };
  const template = templates.find(({ id: templateId }) => templateId === data?.template_id);
  const scheduled = Boolean(data?.opens_at && new Date(data.opens_at).getTime() > Date.now());
  const locale: Locale = data?.locale === "ru" || data?.locale === "en" ? data.locale : "uz";
  const title = scheduled ? "Siz uchun sirli tabrik tayyor! | TabrikUz"
    : data?.recipient ? `${data.recipient} uchun maxsus tabrik | TabrikUz` : fallbackTitle;
  const description = scheduled ? "Bu maxsus tabrik belgilangan vaqtda ochiladi. TabrikUz — Quvonchni ulashing!"
    : data?.message?.trim().slice(0, 180) || fallbackDescription;
  const image = template?.image ?? "/art/gift.webp";
  return {
    title: data ? title : fallbackTitle,
    description: data ? description : fallbackDescription,
    robots: { index: false, follow: false },
    referrer: "no-referrer",
    openGraph: {
      type: "website", url: `/g/${id}`, siteName: "TabrikUz", title: data ? title : fallbackTitle,
      description: data ? description : fallbackDescription,
      locale: locale === "ru" ? "ru_RU" : locale === "en" ? "en_US" : "uz_UZ",
      images: [{ url: new URL(image, siteOrigin).href, width: 1320, height: 880, alt: template?.title[locale] ?? "TabrikUz tabriknomasi" }],
    },
    twitter: { card: "summary_large_image", title: data ? title : fallbackTitle, description: data ? description : fallbackDescription, images: [new URL(image, siteOrigin).href] },
  };
}

export default async function GreetingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isCardId(id)) notFound();
  return <CloudReceiver id={id} />;
}
