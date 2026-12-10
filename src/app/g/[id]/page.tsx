import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isCardId } from "@/lib/cloud-cards";
import { CloudReceiver } from "./shared-greeting";

export const metadata: Metadata = {
  title: "TabrikUz — Tabrik",
  description: "TabrikUz orqali jo‘natilgan tabrikni oching.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function GreetingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isCardId(id)) notFound();
  return <CloudReceiver id={id} />;
}
