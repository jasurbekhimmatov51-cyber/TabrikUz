"use client";

import { useEffect, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { AudioLines, Clock, Gift, Heart, LockKeyhole, Music, Send, Sparkles } from "lucide-react";
import { PartyActivity } from "@/components/party-experiences";
import { languagePath, templates, type Locale } from "@/lib/catalog";
import type { CloudCardView, OpenCloudCard } from "@/lib/cloud-cards";
import styles from "./shared-greeting.module.css";

const copy = {
  uz: {
    title: "Siz uchun tabrik", from: "Tabriklovchi", loading: "Tabrik ochilmoqda…", unavailable: "Tabrikni ochib bo‘lmadi.",
    offline: "Ma’lumotlar bazasi hali sozlanmagan.", locked: "Sirli tabrik", opens: "Tabrik ochiladigan vaqt",
    newGreeting: "O‘z tabrigingizni yarating", music: "Musiqa", voice: "Ovozli tilak", mediaUnavailable: "Bir yoki bir nechta media faylini ochib bo‘lmadi.", notes: "Do‘stlarning tilaklari",
    invite: "Tabrikka tilak qo‘shing", invited: "Do‘stingiz sizni birgalikda tabrik yozishga taklif qildi.",
    name: "Ismingiz", message: "Tilagingiz", send: "Tilakni yuborish", sending: "Yuborilmoqda…",
    sent: "Tilagingiz qo‘shildi.", invalid: "Bu taklif havolasi yaroqsiz.", closed: "Tilaklarni qabul qilish yakunlandi.",
    limit: "Bu tabrikka eng ko‘pi bilan 16 ta tilak qo‘shish mumkin.", error: "Tilakni yuborib bo‘lmadi.",
    greeting: "Tabrikni ochish", days: "kun", hours: "soat", minutes: "daqiqa", seconds: "soniya",
  },
  ru: {
    title: "Поздравление для вас", from: "Отправитель", loading: "Открываем поздравление…", unavailable: "Не удалось открыть поздравление.",
    offline: "База данных пока не настроена.", locked: "Поздравление-сюрприз", opens: "Поздравление откроется",
    newGreeting: "Создать своё поздравление", music: "Музыка", voice: "Голосовое поздравление", mediaUnavailable: "Не удалось открыть некоторые медиафайлы.", notes: "Пожелания друзей",
    invite: "Добавьте пожелание", invited: "Ваш друг пригласил вас вместе подписать открытку.",
    name: "Ваше имя", message: "Ваше пожелание", send: "Отправить пожелание", sending: "Отправляем…",
    sent: "Пожелание добавлено.", invalid: "Ссылка-приглашение недействительна.", closed: "Приём пожеланий завершён.",
    limit: "К этому поздравлению можно добавить до 16 пожеланий.", error: "Не удалось отправить пожелание.",
    greeting: "Открыть поздравление", days: "дн.", hours: "ч.", minutes: "мин.", seconds: "сек.",
  },
  en: {
    title: "A greeting for you", from: "From", loading: "Opening the greeting…", unavailable: "This greeting couldn’t be opened.",
    offline: "The database hasn’t been configured yet.", locked: "A surprise greeting", opens: "This greeting opens",
    newGreeting: "Create your own greeting", music: "Music", voice: "Voice message", mediaUnavailable: "One or more media files couldn’t be opened.", notes: "Wishes from friends",
    invite: "Add your wishes", invited: "Your friend invited you to sign a group greeting.",
    name: "Your name", message: "Your message", send: "Send your wishes", sending: "Sending…",
    sent: "Your wishes were added.", invalid: "This invitation link is invalid.", closed: "This greeting has closed for contributions.",
    limit: "This greeting has reached its limit of 16 messages.", error: "Your wishes couldn’t be added.",
    greeting: "Open the greeting", days: "days", hours: "hours", minutes: "minutes", seconds: "seconds",
  },
};

function Shell({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <main className={styles.page} lang={locale}>
      <Link href={languagePath(locale)} className={styles.brand}>
        <span><Gift size={20} aria-hidden="true" /></span> Tabrik<span>Uz</span>
      </Link>
      {children}
    </main>
  );
}

function Countdown({ seconds, locale }: { seconds: number; locale: Locale }) {
  const t = copy[locale];
  const units = [
    [Math.floor(seconds / 86400), t.days],
    [Math.floor((seconds % 86400) / 3600), t.hours],
    [Math.floor((seconds % 3600) / 60), t.minutes],
    [seconds % 60, t.seconds],
  ] as const;
  return (
    <div className={styles.countdown} aria-live="off">
      {units.map(([value, label]) => (
        <span key={label}><strong>{String(value).padStart(2, "0")}</strong>{label}</span>
      ))}
    </div>
  );
}

function Greeting({ card }: { card: OpenCloudCard }) {
  const template = templates.find(({ id }) => id === card.templateId);
  const t = copy[card.locale];
  return (
    <div className={styles.revealed}>
      <article className={styles.greeting} data-frame={template?.frame} style={{ "--greeting-accent": template?.palette ?? "#ffce8c" } as CSSProperties}>
        <div className={styles.cover} style={template ? { backgroundImage: `url("${template.image}")` } : undefined}>
          <div className={styles.coverShade} />
          <div className={styles.coverContent}>
            <Sparkles size={24} aria-hidden="true" />
            <p>{template?.title[card.locale] ?? t.title}</p>
            <h1>{card.recipient || t.title}</h1>
          </div>
        </div>
        <div className={styles.message}>
          <p>{card.message}</p>
          {card.sender && <strong>{t.from} · {card.sender}</strong>}
        </div>
      </article>
      {card.photoUrl && (
        // The image comes from the private Supabase bucket via a short-lived URL.
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.photo} alt={t.title} src={card.photoUrl} width={1200} height={900} loading="lazy" referrerPolicy="no-referrer" />
      )}
      {(card.musicUrl || card.voiceUrl) && (
        <section className={styles.media}>
          {card.musicUrl && <div><p><Music size={18} aria-hidden="true" />{t.music}</p><audio src={card.musicUrl} controls preload="metadata" aria-label={t.music} /></div>}
          {card.voiceUrl && <div><p><AudioLines size={18} aria-hidden="true" />{t.voice}</p><audio src={card.voiceUrl} controls preload="metadata" aria-label={t.voice} /></div>}
        </section>
      )}
      {card.mediaUnavailable && <p className={styles.mediaUnavailable} role="status">{t.mediaUnavailable}</p>}
      {card.activity && <PartyActivity mode={card.activity} locale={card.locale} />}
      {card.contributions.length > 0 && (
        <section className={styles.wishes}>
          <h2><Heart size={20} aria-hidden="true" />{t.notes}</h2>
          {card.contributions.map(({ sender, message, createdAt }, index) => (
            <article key={`${createdAt}-${index}`}>
              <strong>{sender}</strong>
              <p>{message}</p>
            </article>
          ))}
        </section>
      )}
      <p className={styles.attribution}>TabrikUz bilan yaratilgan · <Link href={languagePath(card.locale)}>tabriklar.vercel.app</Link></p>
      <Link href={languagePath(card.locale)} className={styles.primary}><Gift size={18} aria-hidden="true" />{t.newGreeting}</Link>
    </div>
  );
}

export function CloudReceiver({ id }: { id: string }) {
  const [view, setView] = useState<CloudCardView | null>(null);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const abort = new AbortController();
    let interval: ReturnType<typeof setInterval> | undefined;
    let next: ReturnType<typeof setTimeout> | undefined;
    let recordedView = false;

    async function load() {
      try {
        const response = await fetch(`/api/cards/${id}`, { signal: abort.signal, cache: "no-store" });
        if (!response.ok) {
          const result = await response.json();
          setError(result.error);
          return;
        }
        const data: CloudCardView = await response.json();
        if (data.state === "locked") {
          const delay = Math.max(0, new Date(data.opensAt).getTime() - new Date(data.serverTime).getTime());
          const localDeadline = Date.now() + delay;
          const tick = () => setSeconds(Math.max(0, Math.ceil((localDeadline - Date.now()) / 1000)));
          tick();
          interval = setInterval(tick, 1000);
          next = setTimeout(() => {
            clearInterval(interval);
            void load();
          }, Math.min(delay + 250, 2_147_480_000));
        }
        setView(data);
        if (!recordedView) {
          recordedView = true;
          const locale = data.state === "open" ? data.card.locale : data.locale;
          void fetch("/api/analytics", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ event: "page_view", locale }),
            keepalive: true,
          }).catch(() => {});
        }
      } catch {
        if (!abort.signal.aborted) setError("database_error");
      }
    }
    void load();

    return () => {
      abort.abort();
      clearInterval(interval);
      clearTimeout(next);
    };
  }, [id]);

  const locale = view?.state === "open" ? view.card.locale : (view?.locale ?? "uz");
  const t = copy[locale];
  return (
    <Shell locale={locale}>
      {error ? (
        <section className={styles.panel}>
          <Gift size={30} aria-hidden="true" />
          <h1>{error === "unconfigured" ? t.offline : t.unavailable}</h1>
          <Link href={languagePath(locale)} className={styles.primary}>{t.newGreeting}</Link>
        </section>
      ) : !view ? (
        <p className={styles.loading} role="status">{t.loading}</p>
      ) : view.state === "locked" ? (
        <section className={styles.panel}>
          <div className={styles.seal}><LockKeyhole size={31} aria-hidden="true" /></div>
          <h1>{t.locked}</h1>
          <p className={styles.openDate}><Clock size={17} aria-hidden="true" />{t.opens}</p>
          <time dateTime={view.opensAt}>
            {new Intl.DateTimeFormat(locale === "uz" ? "uz-Latn" : locale, { dateStyle: "long", timeStyle: "short" }).format(new Date(view.opensAt))}
          </time>
          <Countdown seconds={seconds} locale={locale} />
        </section>
      ) : (
        <Greeting card={view.card} />
      )}
    </Shell>
  );
}

export function CloudInvite({ id, locale }: { id: string; locale: Locale }) {
  const t = copy[locale];
  const [sender, setSender] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const busy = status === "sending";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const inviteToken = window.location.hash.slice(1);
    if (!/^[A-Za-z0-9_-]{43}$/.test(inviteToken)) {
      setStatus("invalid_invite");
      return;
    }
    setStatus("sending");
    try {
      const response = await fetch(`/api/cards/${id}/contributions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sender, message, inviteToken }),
      });
      const result = await response.json();
      if (response.ok && result.ok) {
        window.history.replaceState({}, "", window.location.pathname + window.location.search);
        setStatus("sent");
      } else {
        setStatus(result.error ?? "error");
      }
    } catch {
      setStatus("error");
    }
  }

  const problem = status === "invalid_invite" ? t.invalid : status === "limit_reached" ? t.limit :
    status === "closed" ? t.closed : status === "unconfigured" ? t.offline : t.error;

  return (
    <Shell locale={locale}>
      <section className={styles.panel}>
        <div className={styles.seal}><Heart size={29} aria-hidden="true" /></div>
        <h1>{t.invite}</h1>
        {status === "sent" ? (
          <>
            <p role="status">{t.sent}</p>
            <Link href={`/g/${id}`} className={styles.primary}>{t.greeting}</Link>
          </>
        ) : (
          <>
            <p>{t.invited}</p>
            <form onSubmit={submit} className={styles.form}>
              <label>{t.name}
                <input required maxLength={80} value={sender} onChange={(event) => setSender(event.target.value)} />
              </label>
              <label>{t.message}
                <textarea required maxLength={500} rows={4} value={message} onChange={(event) => setMessage(event.target.value)} />
              </label>
              {status && !busy && <p role="alert" className={styles.error}>{problem}</p>}
              <button className={styles.primary} type="submit" disabled={busy || !sender.trim() || !message.trim()}>
                <Send size={16} aria-hidden="true" />{busy ? t.sending : t.send}
              </button>
            </form>
          </>
        )}
      </section>
    </Shell>
  );
}
