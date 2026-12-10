import type { Metadata } from "next";
import Link from "next/link";
import { createServiceClient, getCurrentUser, hasGoogleAuth, hasSupabase, isAdmin } from "@/lib/supabase-server";
import { isLocale } from "@/lib/request-validation";

export const metadata: Metadata = {
  title: "Admin • TabrikUz",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type Stats = {
  members: number;
  premiumMembers: number;
  savedCards: number;
  events: Record<string, number>;
  daily: { day: string; views: number; cards: number }[];
  locales: Record<string, number>;
  categories: Record<string, number>;
  revenue: { currency: string; count: number; total: number }[];
};

const localeTags = { uz: "uz-UZ", ru: "ru-RU", en: "en-US" };
const content = {
  uz: {
    title: "Boshqaruv paneli", home: "Bosh sahifa", unavailable: "Supabase sozlanmagan.", signin: "Administrator hisobi bilan kiring.", login: "Google orqali kirish",
    forbidden: "Bu sahifa administratorlar uchun.", loadError: "Statistikani yuklab bo‘lmadi. Supabase migratsiyasi va server kalitini tekshiring.",
    members: "Hisoblar", premium: "Premium hisoblar", saved: "Saqlangan tabriklar", views: "Sahifa ko‘rishlari", cards: "Yaratilgan tabriklar", image: "Rasm yuklashlari",
    video: "Video yuklashlari", shares: "Ulashishlar", period: "Soʻnggi 30 kun", day: "Sana", income: "To‘lovlar", count: "Xaridlar", sum: "Jami",
    languages: "Tillar bo‘yicha ko‘rishlar", categories: "Toifa bo‘yicha tabriklar", empty: "Hali ma’lumot yo‘q.",
    labels: { birthday: "Tug‘ilgan kun", wedding: "To‘y", holiday: "Bayramlar", gratitude: "Minnatdorchilik", general: "Umumiy" },
  },
  ru: {
    title: "Панель управления", home: "Главная", unavailable: "Supabase не настроен.", signin: "Войдите в аккаунт администратора.", login: "Войти через Google",
    forbidden: "Страница доступна администраторам.", loadError: "Не удалось загрузить статистику. Проверьте миграции и серверный ключ Supabase.",
    members: "Аккаунты", premium: "Премиум-аккаунты", saved: "Сохранённые открытки", views: "Просмотры страниц", cards: "Созданные открытки", image: "Скачивания изображений",
    video: "Скачивания видео", shares: "Отправки", period: "Последние 30 дней", day: "Дата", income: "Платежи", count: "Покупки", sum: "Сумма",
    languages: "Просмотры по языку", categories: "Открытки по категории", empty: "Данных пока нет.",
    labels: { birthday: "День рождения", wedding: "Свадьба", holiday: "Праздники", gratitude: "Благодарность", general: "Общее" },
  },
  en: {
    title: "Admin dashboard", home: "Home", unavailable: "Supabase is unavailable.", signin: "Sign in with an administrator account.", login: "Sign in with Google",
    forbidden: "This page is available to administrators.", loadError: "Statistics could not load. Check the Supabase migrations and server key.",
    members: "Accounts", premium: "Premium accounts", saved: "Saved greetings", views: "Page views", cards: "Greetings created", image: "Image downloads",
    video: "Video downloads", shares: "Shares", period: "Last 30 days", day: "Date", income: "Payments", count: "Purchases", sum: "Total",
    languages: "Views by language", categories: "Greetings by category", empty: "No data yet.",
    labels: { birthday: "Birthday", wedding: "Wedding", holiday: "Holidays", gratitude: "Gratitude", general: "General" },
  },
};

const panel = "rounded-3xl border border-purple-100 bg-white p-5 shadow-[0_10px_30px_rgba(70,40,120,.06)] sm:p-6";
const cell = "border-b border-purple-100 px-3 py-2.5 text-left last:text-right";

function Breakdown({ title, items, empty, format, names }: {
  title: string;
  items: Record<string, number>;
  empty: string;
  format: (value: number) => string;
  names: Record<string, string>;
}) {
  const rows = Object.entries(items).sort(([, a], [, b]) => b - a);
  return (
    <section className={panel}>
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {rows.length ? (
        <dl className="divide-y divide-purple-100">
          {rows.map(([key, value]) => (
            <div key={key} className="flex items-center justify-between gap-4 py-2.5">
              <dt>{names[key] ?? key}</dt><dd className="font-semibold">{format(value)}</dd>
            </div>
          ))}
        </dl>
      ) : <p>{empty}</p>}
    </section>
  );
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const { lang } = await searchParams;
  const locale = isLocale(lang) ? lang : "uz";
  const copy = content[locale];
  const format = new Intl.NumberFormat(localeTags[locale]);
  const user = await getCurrentUser();
  const googleEnabled = !user && await hasGoogleAuth();
  const service = isAdmin(user) ? createServiceClient() : null;
  const result = service ? await service.rpc("tabrikuz_admin_stats") : null;
  const stats = result?.error || !result?.data ? null : result.data as Stats;

  const metrics = stats ? [
    [copy.members, stats.members], [copy.premium, stats.premiumMembers], [copy.saved, stats.savedCards],
    [copy.views, stats.events.page_view], [copy.cards, stats.events.card_generated],
    [copy.image, stats.events.image_download], [copy.video, stats.events.video_download], [copy.shares, stats.events.card_shared],
  ] as const : [];

  return (
    <main lang={locale} className="min-h-screen bg-[#f9f6ff] px-4 py-10 text-[#2b173e] sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <nav aria-label={copy.home} className="flex flex-wrap items-center justify-between gap-4">
          <Link href={locale === "uz" ? "/" : `/${locale}`} className="font-bold text-[#713cd1]">TabrikUz · {copy.home}</Link>
          <div className="flex gap-3" aria-label={copy.languages}>
            {(["uz", "ru", "en"] as const).map((item) => (
              <Link key={item} href={`/admin?lang=${item}`} aria-current={locale === item ? "page" : undefined}
                className={`rounded-xl px-3 py-1.5 font-medium ${locale === item ? "bg-[#713cd1] text-white" : "bg-white text-[#713cd1]"}`}>
                {item.toUpperCase()}
              </Link>
            ))}
          </div>
        </nav>
        <h1 className="text-3xl font-bold sm:text-4xl">{copy.title}</h1>
        {!stats ? (
          <div className={panel}>
            <p>{!hasSupabase() ? copy.unavailable : !user ? copy.signin : !isAdmin(user) ? copy.forbidden : copy.loadError}</p>
            {googleEnabled && (
              <Link className="mt-4 inline-flex rounded-xl bg-[#713cd1] px-4 py-2 font-semibold text-white"
                href={`/auth/google?next=${encodeURIComponent(`/admin?lang=${locale}`)}`} prefetch={false}>{copy.login}</Link>
            )}
          </div>
        ) : (
          <>
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {metrics.map(([label, value]) => (
                <div key={label} className={panel}>
                  <dt>{label}</dt><dd className="mt-2 text-3xl font-bold text-[#713cd1]">{format.format(value ?? 0)}</dd>
                </div>
              ))}
            </dl>
            <div className="grid gap-4 lg:grid-cols-2">
              <Breakdown title={copy.languages} items={stats.locales} empty={copy.empty} format={format.format} names={{ uz: "O‘zbekcha", ru: "Русский", en: "English" }} />
              <Breakdown title={copy.categories} items={stats.categories} empty={copy.empty} format={format.format} names={copy.labels} />
            </div>
            <section className={panel}>
              <h2 className="mb-4 text-lg font-semibold">{copy.income}</h2>
              {stats.revenue.length ? (
                <ul className="divide-y divide-purple-100">
                  {stats.revenue.map(({ currency, count, total }) => {
                    const currencyFormat = new Intl.NumberFormat(localeTags[locale], { style: "currency", currency: currency.toUpperCase() });
                    const digits = currencyFormat.resolvedOptions().maximumFractionDigits ?? 2;
                    return <li key={currency} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                      <span>{currency.toUpperCase()} · {copy.count} {format.format(count)}</span>
                      <strong>{currencyFormat.format(total / 10 ** digits)}</strong>
                    </li>;
                  })}
                </ul>
              ) : <p>{copy.empty}</p>}
            </section>
            <section className={panel}>
              <h2 className="mb-4 text-lg font-semibold">{copy.period}</h2>
              <div className="overflow-auto">
                <table className="w-full min-w-64 border-collapse">
                  <thead className="bg-purple-50">
                    <tr>{[copy.day, copy.views, copy.cards].map((label) => <th className={cell} scope="col" key={label}>{label}</th>)}</tr>
                  </thead>
                  <tbody>
                    {[...stats.daily].reverse().map(({ day, views, cards }) => (
                      <tr key={day}>
                        <th scope="row" className={`${cell} font-medium`}><time dateTime={day}>{day}</time></th>
                        <td className={cell}>{format.format(views)}</td><td className={cell}>{format.format(cards)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
