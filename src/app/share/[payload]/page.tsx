import { inflateSync } from "node:zlib";
import { Reveal } from "@/components/festive";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Gift, Sparkles } from "lucide-react";
import { templates, type Locale } from "@/lib/catalog";
import { siteOrigin } from "@/lib/seo";
import styles from "./share.module.css";

type Greeting = { templateId: string; recipient: string; sender: string; message: string; locale: Locale; wish:number; mode: string; sound: boolean };
function decode(payload: string): Greeting | null {
  if (!/^(?:z\.)?[A-Za-z0-9_-]{1,9000}$/.test(payload)) return null;
  try {
    const zipped=payload.startsWith("z.")
    const bytes=Buffer.from(zipped?payload.slice(2):payload,"base64url")
    const decoded:unknown=JSON.parse((zipped?inflateSync(bytes,{maxOutputLength:12000}):bytes).toString("utf8"))
    const value:unknown=Array.isArray(decoded)?{t:decoded[0],r:decoded[1],s:decoded[2],m:decoded[3],l:decoded[4],x:decoded[5],b:decoded[6],w:decoded[7]}:decoded
    if (!value || typeof value !== "object") return null;
    const fields = value as Record<string, unknown>;
    const templateId = fields.t ?? fields.templateId;
    const recipient = fields.r ?? fields.recipient;
    const sender = fields.s ?? fields.sender;
    const message = fields.m ?? fields.message;
    const locale = fields.l ?? fields.locale;
    if (typeof templateId !== "string" || !/^[a-z0-9_-]{1,80}$/i.test(templateId) ||
      typeof recipient !== "string" || recipient.length > 70 || typeof sender !== "string" || sender.length > 70 ||
      typeof message !== "string" || !message.trim() || message.length > 440 || !templates.some((t) => t.id === templateId)) return null;
    return { wish:fields.w===1||fields.w===2?fields.w:0, mode: fields.x==="gift" || fields.x==="letter" ? fields.x : "none", sound: fields.b===1, templateId, recipient, sender, message, locale: locale === "ru" || locale === "en" ? locale : "uz" };
  } catch { return null; }
}

export async function generateMetadata({ params }: { params: Promise<{ payload: string }> }): Promise<Metadata> {
  const { payload } = await params;
  const greeting = decode(payload);
  if (!greeting) return { title: "TabrikUz — Quvonchni ulashing!" };
  const template = templates.find(({ id }) => id === greeting.templateId)!;
  const title = greeting.recipient ? `${greeting.recipient} uchun maxsus tabrik | TabrikUz` : `${template.title[greeting.locale]} | TabrikUz`;
  const description = greeting.mode !== "none" ? "Sizga sirli tabrik keldi!" : greeting.message.trim().replace(/\s+/g, " ").slice(0, 180);
  const image = new URL(template.image, siteOrigin).href;
  return {
    title, description, robots: { index: false, follow: false },
    openGraph: { type: "website", url: `/share/${payload}`, siteName: "TabrikUz", title, description,
      locale: greeting.locale === "ru" ? "ru_RU" : greeting.locale === "en" ? "en_US" : "uz_UZ",
      images: [{ url: image, width: 1320, height: 880, alt: template.title[greeting.locale] }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function SharedGreetingPage({ params }: { params: Promise<{ payload: string }> }) {
  const { payload } = await params;
  const greeting = decode(payload);
  if (!greeting) notFound();
  const template = templates.find(({ id }) => id === greeting.templateId)!;
  return (
    <main className={styles.page} lang={greeting.locale}>
      <Link href="/" className={styles.brand}><span><Gift size={19} aria-hidden="true" /></span>Tabrik<span>Uz</span></Link>
      <Reveal card={greeting} wish={greeting.wish} mode={greeting.mode} sound={greeting.sound}>
      <article className={styles.card}>
        <div className={styles.art}>
          <Image src={template.image} alt="" fill sizes="(max-width: 620px) 92vw, 520px" priority className={styles.image} />
          <div className={styles.shade} />
          <div className={styles.cardContent}>
            <Sparkles size={24} aria-hidden="true" />
            <p>{template.title[greeting.locale]}</p>
            {greeting.recipient && <h1>{greeting.recipient}</h1>}
            <blockquote>{greeting.message}</blockquote>
            {greeting.sender && <strong>{greeting.sender}</strong>}
          </div>
          <span className={styles.mark}>TabrikUz bilan yaratilgan</span>
        </div>
      </article>
      
      <p className={styles.attribution}>TabrikUz bilan yaratilgan · <Link href="/">tabriklar.vercel.app</Link></p>
      <Link className={styles.action} href="/">O‘zingiz ham tabrik yarating</Link>
    </Reveal>
    </main>
  );
}
