import type { Metadata } from "next";
import Link from "next/link";
import { Gift } from "lucide-react";
import { languagePath, locales, ui, type Locale } from "@/lib/catalog";

type PrivacyPageProps = {
  searchParams: Promise<{ lang?: string | string[] }>;
};

const languageLabels = { uz: "O‘zbekcha", ru: "Русский", en: "English" };
const privacyPaths = { uz: "/privacy", ru: "/privacy?lang=ru", en: "/privacy?lang=en" };

const copy = {
  uz: {
    title: "Maxfiylik siyosati",
    description: "TabrikUz hisob ma’lumotlari, tabriklar va saytdagi amallarni qanday ishlatishi haqida.",
    languages: "Sahifa tili",
    sections: [
      ["Google orqali kirish", "Google orqali kirganingizda Supabase Auth Google taqdim etgan hisob identifikatori, elektron pochta manzili va ism hamda profil rasmi kabi asosiy profil ma’lumotlarini oladi. TabrikUz bu ma’lumotlardan hisobingizni tanish va kirish seansini saqlash uchun foydalanadi. Google ruxsatlari shu hisob va profil ma’lumotlari bilan cheklangan. Gmail xatlari va Google Drive fayllari bu ruxsatlarga kirmaydi."],
      ["Tabriklaringiz va amallar tarixi", "Hisobingizga saqlagan tabriklaringiz va tabrik yaratish, saqlash, yuklab olish yoki ulashish kabi amallar tarixi Supabase’da hisobingiz bilan bog‘lanadi. Hisob panelida tabriklar va amallar tarixini ko‘rishingiz mumkin. Sayt miqyosidagi Vercel Analytics tashriflar va sahifalar bo‘yicha umumiy statistikani ko‘rsatadi."],
      ["Ulashish", "Havolani olgan har kim tabrikni ochishi mumkin. Ochilish vaqti belgilangan bo‘lsa, tabrik shu vaqtdan keyin ko‘rinadi. Bevosita ulashish havolasida tabrik matni va kiritilgan ismlar bo‘ladi. Bulutdagi havola uchun saqlangan rasm, audio va qo‘shimcha tilaklar Supabase’da saqlanadi."],
      ["Telegram Premium yordami", "Telegram yordam boti yoqilganida, unga yuborgan Premium savolingiz, Telegram’dagi ismingiz, username’ingiz (bo‘lsa) va chat identifikatoringiz ota-ona yoki vasiy boshqaradigan yordam chatiga uzatiladi. Bot karta yoki to‘lov ma’lumotlarini so‘ramaydi va yozishmalarni TabrikUz bazasida saqlamaydi. Karta raqami, CVV/PIN, SMS-kod, parol yoki telefon raqamingizni botga yubormang."],
      ["Ixtiyoriy xizmatlar", "AI orqali matn yozishni tanlasangiz, tanlangan voqea, til va uslub sozlangan matn yaratish xizmatiga yuboriladi. Premium to‘lovi yoqilgach, Payme Business orqali qayta ishlanadi; karta ma’lumotlari saytimizda saqlanmaydi. Google reklamasi sozlangan bo‘lsa, uni o‘zingiz yuklashingiz mumkin."],
    ],
    accountTitle: "Hisob sozlamalari",
    account: "Hisobdan chiqish qurilmangizdagi TabrikUz seansini tugatadi. Google orqali kirish ruxsatini Google hisobingizdan boshqaring.",
    connections: "Google hisobidagi ulanishlarni boshqarish",
  },
  ru: {
    title: "Политика конфиденциальности",
    description: "Как TabrikUz использует данные аккаунта, открытки и сведения о действиях на сайте.",
    languages: "Язык страницы",
    sections: [
      ["Вход через Google", "При входе через Google сервис Supabase Auth получает идентификатор вашего аккаунта Google, адрес электронной почты и предоставленные Google основные данные профиля, например имя и фото. TabrikUz использует эти данные для идентификации аккаунта и поддержания сеанса входа. Разрешения Google ограничены данными аккаунта и профиля. Письма Gmail и файлы Google Диска находятся за пределами этих разрешений."],
      ["Открытки и история действий", "Открытки, которые вы сохраняете, и записи о таких действиях, как создание, сохранение, скачивание или отправка открыток, хранятся в Supabase с привязкой к вашему аккаунту. Открытки и историю можно посмотреть в личном кабинете. Vercel Analytics показывает общую статистику посещений и страниц сайта."],
      ["Отправка открыток", "Открытку может посмотреть любой, у кого есть ссылка. Если назначено время открытия, она станет доступна после указанного времени. Прямая ссылка содержит текст и указанные имена. Фото, аудио и дополнительные пожелания для облачной ссылки хранятся в Supabase."],
      ["Поддержка Premium в Telegram", "Если бот поддержки Telegram включён, вопрос о Premium, ваше имя и Telegram chat ID, а также username (если он есть), передаются в чат поддержки под управлением родителя или опекуна. Бот не запрашивает данные карты или оплаты, а переписка не сохраняется в базе TabrikUz. Не отправляйте боту номер карты, CVV/PIN, SMS-код, пароль или номер телефона."],
      ["Дополнительные сервисы", "Если вы попросите ИИ написать пожелание, выбранные повод, язык и стиль будут переданы настроенному сервису генерации. После включения оплата Premium будет обрабатываться через Payme Business; данные карты на сайте не сохраняются. Если реклама Google подключена, её можно загрузить по желанию."],
    ],
    accountTitle: "Управление аккаунтом",
    account: "Выход из аккаунта завершает сеанс TabrikUz на вашем устройстве. Управляйте разрешением на вход через Google в своём аккаунте Google.",
    connections: "Управление подключениями в аккаунте Google",
  },
  en: {
    title: "Privacy policy",
    description: "How TabrikUz uses account information, greetings, and activity on the site.",
    languages: "Page language",
    sections: [
      ["Google sign-in", "When you sign in with Google, Supabase Auth receives your Google account identifier, email address, and basic profile information Google shares, such as your name and profile picture. TabrikUz uses this information to identify your account and maintain your sign-in session. Google permissions are limited to account and profile information. Gmail messages and Google Drive files are outside these permissions."],
      ["Greetings and activity history", "Greetings you save and records of actions such as creating, saving, downloading, or sharing greetings are stored in Supabase and associated with your account. You can see your greetings and activity in your account dashboard. Vercel Analytics provides aggregate traffic and page statistics."],
      ["Sharing greetings", "Anyone with a share link can view the greeting after its scheduled opening time, if you set one. Direct share links contain the greeting text and the names you enter. Photos, audio, and additional wishes added to a cloud share link are stored in Supabase."],
      ["Telegram Premium support", "When the Telegram support bot is enabled, your Premium question, Telegram name, chat ID, and username (if available) are forwarded to a support chat managed by a parent or guardian. The bot does not request card or payment details, and TabrikUz does not store those messages in its database. Do not send a card number, CVV/PIN, SMS code, password, or phone number to the bot."],
      ["Optional services", "If you choose to have AI write a message, the occasion, language, and tone you select are sent to the configured text generation service. Once enabled, Payme Business will process Premium checkout; card details are not stored on this site. If Google ads are configured, you can choose whether to load them."],
    ],
    accountTitle: "Account controls",
    account: "Signing out ends your TabrikUz session on this device. Manage Google sign-in permission from your Google Account.",
    connections: "Manage your Google Account connections",
  },
} satisfies Record<Locale, {
  title: string;
  description: string;
  languages: string;
  sections: [string, string][];
  accountTitle: string;
  account: string;
  connections: string;
}>;

async function privacyLocale(searchParams: PrivacyPageProps["searchParams"]): Promise<Locale> {
  const { lang } = await searchParams;
  return lang === "en" || lang === "ru" ? lang : "uz";
}

export async function generateMetadata({ searchParams }: PrivacyPageProps): Promise<Metadata> {
  const locale = await privacyLocale(searchParams);
  return {
    title: `${copy[locale].title} | TabrikUz`,
    description: copy[locale].description,
    alternates: { canonical: privacyPaths[locale], languages: { ...privacyPaths, "x-default": privacyPaths.uz } },
  };
}

export default async function PrivacyPage({ searchParams }: PrivacyPageProps) {
  const locale = await privacyLocale(searchParams);
  const text = copy[locale];

  return (
    <div lang={locale}>
      <header className="site-header">
        <div className="shell flex min-h-[74px] flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
          <Link href={languagePath(locale)} className="brand" aria-label={`TabrikUz — ${ui[locale].home}`}>
            <span className="brand-symbol"><Gift size={20} aria-hidden="true" /></span>
            <span>Tabrik<span>Uz</span></span>
          </Link>
          <nav className="flex flex-wrap gap-x-3 gap-y-2 text-sm font-bold text-[var(--muted)]" aria-label={text.languages}>
            {locales.map((language) => (
              <Link
                key={language}
                href={privacyPaths[language]}
                lang={language}
                hrefLang={language}
                aria-current={locale === language ? "page" : undefined}
                className="rounded-sm py-2 hover:text-[var(--gold-light)] aria-[current=page]:text-[var(--gold-light)]"
              >
                {languageLabels[language]}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[740px] px-4 py-10 sm:px-8 sm:py-16">
        <h1 className="font-[var(--font-display)] text-4xl font-semibold leading-tight sm:text-5xl">{text.title}</h1>
        <p className="mt-3 text-lg leading-relaxed text-[var(--muted)]">{text.description}</p>
        <article className="mt-8 grid gap-7 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-8">
          {text.sections.map(([title, paragraph]) => (
            <section key={title}>
              <h2 className="font-[var(--font-display)] text-2xl font-semibold leading-tight">{title}</h2>
              <p className="mt-2 leading-relaxed text-[var(--muted)]">{paragraph}</p>
            </section>
          ))}
          <section>
            <h2 className="font-[var(--font-display)] text-2xl font-semibold leading-tight">{text.accountTitle}</h2>
            <p className="mt-2 leading-relaxed text-[var(--muted)]">{text.account}</p>
            <a className="mt-3 inline-block text-[var(--gold-light)] underline underline-offset-4" href="https://myaccount.google.com/connections">
              {text.connections}
            </a>
          </section>
        </article>
        <Link href={languagePath(locale)} className="button button-outline mt-6">{ui[locale].home}</Link>
      </main>
    </div>
  );
}
