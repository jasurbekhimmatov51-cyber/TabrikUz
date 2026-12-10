import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isCardId } from "@/lib/cloud-cards";
import { isLocale } from "@/lib/request-validation";
import { CloudInvite } from "../shared-greeting";

export const metadata: Metadata = {
  title: "TabrikUz — Tabrik uchun taklif",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function InvitePage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { id } = await params;
  if (!isCardId(id)) notFound();
  const { lang } = await searchParams;
  return <CloudInvite id={id} locale={isLocale(lang) ? lang : "uz"} />;
}
