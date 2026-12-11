import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Gift } from "lucide-react";
import { siteOrigin } from "@/lib/seo";

const holidays = {
  "yangi-yil": {
    title: "Yangi yil tabriklari va chiroyli tilaklar | TabrikUz",
    description: "Yangi yil uchun shaxsiy tabriknoma yarating. Chiroyli qishki dizaynni tanlab, tilagingizni yozing va yaqinlaringizga ulashing.",
    heading: "Yangi yil uchun tabriknoma yarating",
    paragraphs: [
      "Yangi yil — yaqinlarga ezgu tilaklar va yangi umidlarni ulashish uchun ajoyib fursat. TabrikUz’da qishki dizaynni tanlab, tabrikni ism va o‘zingizning samimiy so‘zlaringiz bilan bezang.",
      "Tayyor tabrikni havola yoki Telegram orqali yuboring, xohlasangiz rasm yoki video shaklida ham saqlang.",
    ],
    image: "/art/winter.webp",
  },
  navroz: {
    title: "Navro‘z tabriklari va bahor tilaklari | TabrikUz",
    description: "Navro‘z bayramiga bag‘ishlab o‘zbekcha tabrik yarating. Bahoriy dizayn tanlang, tilak yozing va do‘stlaringizga yuboring.",
    heading: "Navro‘z bayrami uchun tabriklar",
    paragraphs: [
      "Navro‘z — yangilanish, mehr-oqibat va bahor quvonchi bayrami. Yaqinlaringizga bahoriy kayfiyat ulashish uchun shaxsiy tabriknoma tayyorlang.",
      "Dizayn tanlang, ism va tilagingizni kiriting, so‘ng tayyor tabrikni havola yoki Telegram orqali ulashing.",
    ],
    image: "/art/nowruz.webp",
  },
  hayit: {
    title: "Hayit muborak tabriklari va tilaklari | TabrikUz",
    description: "Hayit bayrami uchun samimiy o‘zbekcha tabriknoma tayyorlang. Nafis dizaynni tanlab, yaqinlaringizga ezgu tilak yuboring.",
    heading: "Hayit bayrami uchun samimiy tilaklar",
    paragraphs: [
      "Hayit — mehr, shukrona va ezgu tilaklarni ulashadigan qutlug‘ ayyom. Oila a’zolaringiz va do‘stlaringiz uchun o‘ziga xos tabrik yarating.",
      "TabrikUz’da mos dizaynni tanlab, matnni shaxsiylashtiring va uni Telegram’da yoki havola orqali yuboring.",
    ],
    image: "/art/eid.webp",
  },
  "tugilgan-kun": {
    title: "Tug‘ilgan kun tabriklari va tilaklari | TabrikUz",
    description: "Tug‘ilgan kun uchun ismga mos shaxsiy tabriknoma yarating. Dizayn va tilakni tanlab, do‘stingizga havola yoki Telegram orqali yuboring.",
    heading: "Tug‘ilgan kun uchun shaxsiy tabrik",
    paragraphs: [
      "Tug‘ilgan kun tabrigi yaqin insoningizni xursand qilishning samimiy usuli. Chiroyli dizayn tanlang, ismni kiriting va o‘zingizning tilagingizni yozing.",
      "Tayyor tabrikni havola sifatida yoki Telegram orqali yuboring. Uni rasm yoki video ko‘rinishida saqlash ham mumkin.",
    ],
    image: "/art/birthday.webp",
  },
  toy: {
    title: "To‘y tabriklari va nikoh tilaklari | TabrikUz",
    description: "To‘y va nikoh munosabati bilan nafis tabriknoma yarating. Yangi turmush qurganlarga o‘z tilagingizni yozib, Telegram orqali ulashing.",
    heading: "To‘y va nikoh uchun tabriknoma",
    paragraphs: [
      "To‘y — ikki insonning yangi hayot yo‘lidagi quvonchli boshlanishi. Yangi oilaga baxt va totuvlik tilaklaringizni o‘ziga xos tabrik orqali yetkazing.",
      "Nafis dizayn tanlang, tabrik matnini yozing va tayyor havolani yaqinlaringiz bilan ulashing.",
    ],
    image: "/art/wedding.webp",
  },
} as const;

type Slug = keyof typeof holidays;
const slugs = Object.keys(holidays) as Slug[];

export function generateStaticParams() {
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!Object.hasOwn(holidays, slug)) return {};
  const holiday = holidays[slug as Slug];
  const canonical = `/bayramlar/${slug}`;
  return {
    title: holiday.title,
    description: holiday.description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      siteName: "TabrikUz",
      locale: "uz_UZ",
      title: holiday.title,
      description: holiday.description,
      images: [{ url: holiday.image, width: 1320, height: 880, alt: holiday.heading }],
    },
    twitter: { card: "summary_large_image", title: holiday.title, description: holiday.description, images: [holiday.image] },
  };
}

export default async function HolidayPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!Object.hasOwn(holidays, slug)) notFound();
  const holiday = holidays[slug as Slug];
  return (
    <main lang="uz" className="mx-auto min-h-screen max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
      <header className="mb-10 flex items-center justify-between">
        <Link href="/" className="brand"><span className="brand-symbol"><Gift size={20} aria-hidden="true" /></span><span>Tabrik<span>Uz</span></span></Link>
        <Link href="/" className="button button-outline">Tabrik yaratish</Link>
      </header>
      <article className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="relative aspect-[16/8] min-h-52">
          <Image src={holiday.image} alt={holiday.heading} fill loading="lazy" sizes="(max-width: 768px) 100vw, 920px" className="object-cover" />
        </div>
        <div className="px-5 py-7 sm:px-10 sm:py-10">
          <p className="mb-3 text-sm font-extrabold uppercase tracking-[.16em] text-[var(--gold-light)]">TabrikUz · Bayramlar</p>
          <h1 className="max-w-3xl font-[var(--font-display)] text-3xl font-semibold leading-tight sm:text-5xl">{holiday.heading}</h1>
          <div className="mt-5 grid max-w-3xl gap-4 text-base leading-relaxed text-[var(--muted)] sm:text-lg">
            {holiday.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>
          <Link href="/" className="button button-primary mt-8">Shaxsiy tabrik yaratish</Link>
        </div>
      </article>
    </main>
  );
}
