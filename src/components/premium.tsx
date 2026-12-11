"use client";

import { useEffect, useId, useRef, useState } from "react";
import { isTelegramMiniApp } from "./telegram-bridge";
import styles from "./premium.module.css";

type Locale = "uz" | "ru" | "en";

type PremiumDialogProps = {
  locale: Locale;
  premiumPriceUzs?: number;
  onClose: () => void;
  isPremium: boolean;
  isSignedIn?: boolean;
  canCheckout?: boolean;
  telegramContactUrl?: string | null;
  onSignIn?: () => void;
};

const labels = {
  uz: {
    title: "TabrikUz Premium",
    description: "Tabriklaringizga alohida uslub bering.",
    free: "Bepul",
    premium: "Premium",
    freePrice: "0 so‘m",
    premiumPrice: "10 000 so‘m · bir marta",
    freeFeatures: ["Bepul shablonlar", "PNG va animatsion video", "Telegram va havola orqali ulashish"],
    premiumFeatures: ["Bepul rejadagi barcha imkoniyatlar", "Premium shablonlar", "Reklamasiz foydalanish"],
    keepFree: "Bepul rejada qolish",
    checkout: "To‘lovni davom ettirish",
    checkoutUnavailable: "To‘lov hozircha ulanmagan",
    openCheckout: "To‘lov sahifasi ochilmoqda…",
    signIn: "Google orqali kirish",
    signInHint: "Premium hisobingizga biriktiriladi.",
    unconfigured: "Onlayn to‘lov provayderi hali ulanmagan.",
    askTelegram: "Telegram Premium botini ochish",
    contactHint: "Bot faqat Premium savolingizni kattalar boshqaradigan yordam chatiga yuboradi. Bot to‘lov olmaydi va Premium’ni avtomatik yoqmaydi.",
    checking: "To‘lov holati tekshirilmoqda…",
    telegram: "Telegram Mini App ichida Premium xaridi mavjud emas.",
    active: "Premium faol",
    priceHint: "10 000 so‘m. To‘lov faqat xavfsiz provayder ulangach ochiladi.",
    failed: "To‘lov sahifasini ochib bo‘lmadi. Yana urinib ko‘ring.",
    close: "Yopish",
  },
  ru: {
    title: "TabrikUz Premium",
    description: "Придайте своим поздравлениям особый стиль.",
    free: "Бесплатно",
    premium: "Премиум",
    freePrice: "0 сумов",
    premiumPrice: "10 000 сумов · один раз",
    freeFeatures: ["Бесплатные шаблоны", "PNG и анимированное видео", "Отправка в Telegram и по ссылке"],
    premiumFeatures: ["Все бесплатные функции", "Премиум-шаблоны", "Без рекламы"],
    keepFree: "Остаться на бесплатном плане",
    checkout: "Продолжить оплату",
    checkoutUnavailable: "Оплата пока не подключена",
    openCheckout: "Открываем страницу оплаты…",
    signIn: "Войти через Google",
    signInHint: "Премиум будет привязан к вашему аккаунту.",
    unconfigured: "Онлайн-оплата пока не настроена.",
    askTelegram: "Открыть Telegram-бот Premium",
    contactHint: "Бот передаст вопрос о Premium в чат поддержки под управлением взрослого. Он не принимает оплату и не включает Premium автоматически.",
    checking: "Проверяем доступность оплаты…",
    telegram: "Покупка Премиума в мини-приложении Telegram недоступна.",
    active: "Премиум активен",
    priceHint: "10 000 сумов. Оплата откроется после подключения платёжного провайдера.",
    failed: "Не удалось открыть страницу оплаты. Попробуйте ещё раз.",
    close: "Закрыть",
  },
  en: {
    title: "TabrikUz Premium",
    description: "Give your greetings a style of their own.",
    free: "Free",
    premium: "Premium",
    freePrice: "Free forever",
    premiumPrice: "UZS 10,000 · once",
    freeFeatures: ["Free templates", "PNG and animated video", "Sharing via Telegram and links"],
    premiumFeatures: ["Everything in Free", "Premium templates", "Ad-free experience"],
    keepFree: "Stay on Free",
    checkout: "Continue to payment",
    checkoutUnavailable: "Payment is not connected yet",
    openCheckout: "Opening checkout…",
    signIn: "Sign in with Google",
    signInHint: "Premium is linked to your account.",
    unconfigured: "Online checkout has yet to be configured.",
    askTelegram: "Open the Premium support bot",
    contactHint: "The bot forwards Premium questions to an adult-managed support chat. It does not take payments or activate Premium automatically.",
    checking: "Checking checkout availability…",
    telegram: "Premium purchases are unavailable in the Telegram Mini App.",
    active: "Premium active",
    priceHint: "UZS 10,000. Checkout opens when a payment provider is connected.",
    failed: "The checkout page could not open. Try again.",
    close: "Close",
  },
} satisfies Record<Locale, Record<string, string | string[]>>;

export function PremiumDialog({ locale, premiumPriceUzs = 10000, onClose, isPremium, isSignedIn, canCheckout, telegramContactUrl, onSignIn }: PremiumDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [telegram, setTelegram] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedPremium, setConfirmedPremium] = useState(false);
  const active = isPremium || confirmedPremium;
  const copy = labels[locale];
  const formattedPrice = new Intl.NumberFormat(locale === "uz" ? "uz-UZ" : locale === "ru" ? "ru-RU" : "en-US", { maximumFractionDigits: 0 }).format(premiumPriceUzs);
  const priceText = locale === "uz" ? `${formattedPrice} so‘m · bir marta` : locale === "ru" ? `${formattedPrice} сумов · один раз` : `UZS ${formattedPrice} · once`;
  const priceHint = locale === "uz" ? `${formattedPrice} so‘m. To‘lov faqat xavfsiz provayder ulangach ochiladi.`
    : locale === "ru" ? `${formattedPrice} сумов. Оплата откроется после подключения платёжного провайдера.`
      : `UZS ${formattedPrice}. Checkout opens when a payment provider is connected.`;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    const detectTelegram = () => setTelegram(isTelegramMiniApp());
    detectTelegram();
    window.addEventListener("focus", detectTelegram);

    return () => {
      element.close();
      window.removeEventListener("focus", detectTelegram);
    };
  }, []);

  async function openCheckout() {
    if (pending || active) return;

    if (isTelegramMiniApp()) {
      setTelegram(true);
      return;
    }

    if (!canCheckout) {
      setError(copy.unconfigured);
      return;
    }

    if (isSignedIn === false && onSignIn) {
      onSignIn();
      return;
    }

    setError(null);
    setPending(true);

    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, telegram: false }),
      });
      const result = await response.json() as { url?: string; error?: string };

      if (response.ok && result.url) {
        const checkout = new URL(result.url);
        if (checkout.protocol === "https:") {
          window.location.assign(checkout.href);
          return;
        }
      }

      if (result.error === "sign_in_required") {
        if (onSignIn) onSignIn();
        else setError(copy.signInHint);
      } else if (result.error === "already_premium") {
        setConfirmedPremium(true);
      } else if (result.error === "unconfigured") {
        setError(copy.unconfigured);
      } else if (result.error === "telegram_checkout_unavailable") {
        setTelegram(true);
      } else {
        setError(copy.failed);
      }
    } catch {
      setError(copy.failed);
    } finally {
      setPending(false);
    }
  }

  let status: string = priceHint;
  if (active) status = copy.active;
  else if (canCheckout === undefined) status = copy.checking;
  else if (!canCheckout && telegramContactUrl) status = copy.contactHint;
  else if (!canCheckout) status = copy.unconfigured;
  else if (telegram) status = copy.telegram;
  else if (isSignedIn === false) status = copy.signInHint;

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.content}>
        <button className={styles.close} type="button" onClick={onClose} aria-label={copy.close}>×</button>
        <header className={styles.header}>
          <span className={styles.sparkle} aria-hidden="true">✦</span>
          <h2 id={titleId}>{copy.title}</h2>
          <p id={descriptionId}>{copy.description}</p>
        </header>
        <div className={styles.plans}>
          <section className={styles.plan} aria-label={copy.free}>
            <h3>{copy.free}</h3>
            <p className={styles.price}>{copy.freePrice}</p>
            <ul>{copy.freeFeatures.map((feature) => <li key={feature}>{feature}</li>)}</ul>
            <button className={styles.secondary} type="button" onClick={onClose}>{active ? copy.close : copy.keepFree}</button>
          </section>
          <section className={`${styles.plan} ${styles.featured}`} aria-label={copy.premium}>
            <h3>{copy.premium}</h3>
            <p className={styles.price}>{priceText}</p>
            <ul>{copy.premiumFeatures.map((feature) => <li key={feature}>{feature}</li>)}</ul>
            {!active && !canCheckout && telegramContactUrl && (
              <a className={`${styles.primary} ${styles.contactLink}`} href={telegramContactUrl} target="_blank" rel="noopener noreferrer">
                {copy.askTelegram}
              </a>
            )}
            {!active && !telegram && !(!canCheckout && telegramContactUrl) && (
              <button className={styles.primary} type="button" onClick={openCheckout} disabled={pending || !canCheckout}>
                {pending ? copy.openCheckout : !canCheckout ? copy.checkoutUnavailable : isSignedIn === false ? copy.signIn : copy.checkout}
              </button>
            )}
            <p className={styles.status} role="status">{status}</p>
            {error && <p className={styles.error} role="alert">{error}</p>}
          </section>
        </div>
      </div>
    </dialog>
  );
}
