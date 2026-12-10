"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Activity, CircleUserRound, Clock3, Crown, Gift, ImageDown, LogOut, PenLine, Plus, Send, Sparkles, Video, X } from "lucide-react";
import type { AccountActivity } from "@/lib/account-activity";
import { languagePath, templates, type Locale } from "@/lib/catalog";
import styles from "./account-dashboard.module.css";

export type SavedGreeting = {
  id: string;
  template_id: string;
  occasion: string;
  recipient: string | null;
  sender: string | null;
  message: string;
  locale: Locale;
  created_at: string;
  updated_at?: string;
};

type Tab = "cards" | "activity";
type ListState<T> = { status: "loading" | "error" | "expired" } | { status: "ready"; items: T[] };

const copy = {
  uz: {
    title: "Mening hisobim", close: "Yopish", free: "Bepul reja", premium: "Premium", admin: "Admin panel", signOut: "Chiqish",
    cards: "Saqlangan tabriklar", activity: "Faoliyat tarixi", create: "Tabrik yaratish", edit: "Tahrirlash", greeting: "Tabriknoma",
    loading: "Yuklanmoqda…", error: "Ma’lumotni yuklab bo‘lmadi.", expired: "Hisob seansi tugadi. Qayta kiring.", retry: "Qayta urinish",
    noCards: "Saqlangan tabriklaringiz hali yo‘q.", noActivity: "Faoliyatingiz hali qayd etilmagan.", templateUnavailable: "Shablon mavjud emas.",
    events: { card_generated: "Tabrik matni yaratildi", image_download: "Rasm yuklab olindi", video_download: "Video yuklab olindi", card_shared: "Tabrik ulashildi", card_saved: "Tabrik saqlandi" },
  },
  ru: {
    title: "Мой аккаунт", close: "Закрыть", free: "Бесплатный план", premium: "Премиум", admin: "Панель администратора", signOut: "Выйти",
    cards: "Сохранённые открытки", activity: "История действий", create: "Создать открытку", edit: "Редактировать", greeting: "Открытка",
    loading: "Загрузка…", error: "Не удалось загрузить данные.", expired: "Сеанс истёк. Войдите снова.", retry: "Повторить",
    noCards: "У вас пока нет сохранённых открыток.", noActivity: "Здесь появятся ваши действия.", templateUnavailable: "Шаблон недоступен.",
    events: { card_generated: "Создан текст поздравления", image_download: "Скачано изображение", video_download: "Скачано видео", card_shared: "Отправлена открытка", card_saved: "Сохранена открытка" },
  },
  en: {
    title: "My account", close: "Close", free: "Free plan", premium: "Premium", admin: "Admin panel", signOut: "Sign out",
    cards: "Saved greetings", activity: "Activity history", create: "Create a card", edit: "Edit", greeting: "Greeting card",
    loading: "Loading…", error: "Could not load your data.", expired: "Your session has expired. Sign in again.", retry: "Try again",
    noCards: "You have no saved greetings yet.", noActivity: "You have no recorded activity yet.", templateUnavailable: "Template unavailable.",
    events: { card_generated: "Generated greeting text", image_download: "Downloaded an image", video_download: "Downloaded a video", card_shared: "Shared a greeting", card_saved: "Saved a greeting" },
  },
} as const;

const eventIcons = { card_generated: Sparkles, image_download: ImageDown, video_download: Video, card_shared: Send, card_saved: Gift } satisfies Record<AccountActivity["event"], typeof Sparkles>;
const languageTag: Record<Locale, string> = { uz: "uz-UZ", ru: "ru-RU", en: "en" };
const tabs: Tab[] = ["cards", "activity"];

function useAccountList<T>(key: Tab) {
  const [state, setState] = useState<ListState<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/account/${key}`, { credentials: "same-origin", cache: "no-store", signal: controller.signal });
        if (controller.signal.aborted) return;
        if (response.status === 401) {
          setState({ status: "expired" });
          return;
        }
        if (!response.ok) throw new Error("Account data unavailable");
        const result = await response.json();
        if (!Array.isArray(result?.[key])) throw new Error("Invalid account data");
        if (!controller.signal.aborted) setState({ status: "ready", items: result[key] });
      } catch {
        if (!controller.signal.aborted) setState({ status: "error" });
      }
    }
    void load();
    return () => controller.abort();
  }, [key, attempt]);

  function retry() {
    setState({ status: "loading" });
    setAttempt((current) => current + 1);
  }

  return [state, retry] as const;
}

function AccountDate({ value, locale, withTime = false }: { value: string; locale: Locale; withTime?: boolean }) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  const format = new Intl.DateTimeFormat(languageTag[locale], { dateStyle: "medium", timeStyle: withTime ? "short" : undefined });
  return <time dateTime={date.toISOString()}>{format.format(date)}</time>;
}

type Props = {
  locale: Locale;
  user: { name: string | null; email: string | null };
  admin: boolean;
  premium: boolean;
  onClose: () => void;
  onOpenCard: (saved: SavedGreeting) => void;
  onCreate: () => void;
};

export default function AccountDashboard({ locale, user, admin, premium, onClose, onOpenCard, onCreate }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [active, setActive] = useState<Tab>("cards");
  const [cards, retryCards] = useAccountList<SavedGreeting>("cards");
  const [activity, retryActivity] = useAccountList<AccountActivity>("activity");
  const t = copy[locale];
  const selected = active === "cards" ? cards : activity;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  function handleTabKey(event: KeyboardEvent<HTMLButtonElement>, tab: Tab) {
    let next: Tab;
    if (event.key === "Home") next = "cards";
    else if (event.key === "End") next = "activity";
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight") next = tab === "cards" ? "activity" : "cards";
    else return;
    event.preventDefault();
    setActive(next);
    document.getElementById(`${headingId}-${next}-tab`)?.focus();
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={headingId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className={styles.content}>
        <button type="button" className={styles.close} aria-label={t.close} onClick={onClose}><X size={20} aria-hidden="true" /></button>
        <header className={styles.header}>
          <div className={styles.avatar}><CircleUserRound size={27} strokeWidth={1.7} aria-hidden="true" /></div>
          <div className={styles.profile}>
            <h2 id={headingId}>{t.title}</h2>
            {(user.name || user.email) && <p>{user.name || user.email}</p>}
            {user.name && user.email && <p className={styles.email}>{user.email}</p>}
          </div>
          <span className={styles.plan}>{premium && <Crown size={15} aria-hidden="true" />}{premium ? t.premium : t.free}</span>
        </header>

        <div className={styles.tabs} role="tablist" aria-labelledby={headingId}>
          {tabs.map((tab) => {
            const Icon = tab === "cards" ? Gift : Activity;
            return <button
              key={tab}
              id={`${headingId}-${tab}-tab`}
              type="button"
              role="tab"
              aria-selected={active === tab}
              aria-controls={`${headingId}-${tab}-panel`}
              tabIndex={active === tab ? 0 : -1}
              onClick={() => setActive(tab)}
              onKeyDown={(event) => handleTabKey(event, tab)}
            ><Icon size={17} aria-hidden="true" />{t[tab]}</button>;
          })}
        </div>

        {tabs.map((tab) => (
          <div
            key={tab}
            id={`${headingId}-${tab}-panel`}
            className={styles.panel}
            role="tabpanel"
            aria-labelledby={`${headingId}-${tab}-tab`}
            tabIndex={0}
            hidden={active !== tab}
          >
            {tab === active && (
              selected.status === "loading" ? <p className={styles.note} role="status">{t.loading}</p>
                : selected.status === "expired" ? <p className={styles.note} role="status">{t.expired}</p>
                : selected.status === "error" ? <div className={styles.note}>
                  <p role="status">{t.error}</p>
                  <button type="button" className={styles.secondary} onClick={active === "cards" ? retryCards : retryActivity}>{t.retry}</button>
                </div>
                : selected.status === "ready" && selected.items.length === 0 ? <p className={styles.note} role="status">{active === "cards" ? t.noCards : t.noActivity}</p>
                : null
            )}
            {tab === "cards" && cards.status === "ready" && cards.items.length > 0 && <ul className={styles.list}>
              {cards.items.map((card) => {
                const templateTitle = templates.find((template) => template.id === card.template_id)?.title[locale];
                const title = card.recipient || templateTitle || t.greeting;
                return <li className={styles.listItem} key={card.id}>
                  <span className={styles.listIcon}><Gift size={18} aria-hidden="true" /></span>
                  <div className={styles.listText}>
                    <h3>{title}</h3>
                    <p>{card.message}</p>
                    <AccountDate value={card.updated_at ?? card.created_at} locale={locale} />
                  </div>
                  {templateTitle ? <button type="button" className={styles.secondary} onClick={() => onOpenCard(card)} aria-label={`${t.edit} — ${title}`}><PenLine size={15} aria-hidden="true" />{t.edit}</button>
                    : <span className={styles.unavailable}>{t.templateUnavailable}</span>}
                </li>;
              })}
            </ul>}
            {tab === "activity" && activity.status === "ready" && activity.items.length > 0 && <ul className={styles.list}>
              {activity.items.map((entry) => {
                const Icon = eventIcons[entry.event];
                if (!Icon) return null;
                return <li className={styles.listItem} key={entry.id}>
                  <span className={styles.listIcon}><Icon size={18} aria-hidden="true" /></span>
                  <div className={styles.listText}>
                    <h3>{t.events[entry.event]}</h3>
                    <span className={styles.eventTime}><Clock3 size={13} aria-hidden="true" /><AccountDate value={entry.createdAt} locale={locale} withTime /></span>
                  </div>
                </li>;
              })}
            </ul>}
          </div>
        ))}

        <footer className={styles.actions}>
          <button type="button" className={styles.primary} onClick={onCreate}><Plus size={17} aria-hidden="true" />{t.create}</button>
          {admin && <a className={styles.secondary} href={`/admin?lang=${locale}`}>{t.admin}</a>}
          <form action="/auth/signout" method="post">
            <input name="next" type="hidden" value={languagePath(locale)} />
            <button type="submit" className={styles.secondary}><LogOut size={16} aria-hidden="true" />{t.signOut}</button>
          </form>
        </footer>
      </div>
    </dialog>
  );
}
