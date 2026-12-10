"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import styles from "./advertisement.module.css";

type Locale = "uz" | "ru" | "en";
type AdQueue = Record<string, unknown>[] & { requestNonPersonalizedAds?: number };
type AdWindow = Window & { adsbygoogle?: AdQueue };

const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "";
const slot = process.env.NEXT_PUBLIC_ADSENSE_SLOT ?? "";
const enabled = process.env.NEXT_PUBLIC_ADS_ENABLED === "true" && /^ca-pub-\d{16}$/.test(client) && /^\d{10}$/.test(slot);
const initialized = new WeakSet<HTMLElement>();

const labels = {
  uz: {
    title: "Reklama",
    details: "Ixtiyoriy, shaxsiylashtirilmagan Google reklamasi.",
    show: "Reklamani yuklash",
    hide: "Reklamani yashirish",
    unavailable: "Hozir reklama mavjud emas.",
  },
  ru: {
    title: "Реклама",
    details: "Необязательная неперсонализированная реклама Google.",
    show: "Загрузить рекламу",
    hide: "Скрыть рекламу",
    unavailable: "Сейчас реклама недоступна.",
  },
  en: {
    title: "Advertisement",
    details: "Optional, non-personalized advertising from Google.",
    show: "Load ad",
    hide: "Hide ad",
    unavailable: "No ad is available right now.",
  },
};

export function Advertisement({ locale, isPremium }: { locale: Locale; isPremium: boolean }) {
  const ad = useRef<HTMLModElement>(null);
  const [requested, setRequested] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const active = enabled && requested && !isPremium;
  const copy = labels[locale];

  useEffect(() => {
    const element = ad.current;
    if (!active || !element) return;

    const observer = new MutationObserver(() => {
      if (element.dataset.adStatus === "unfilled") setUnavailable(true);
    });
    observer.observe(element, { attributes: true, attributeFilter: ["data-ad-status"] });

    if (!initialized.has(element)) {
      initialized.add(element);
      try {
        const adWindow = window as AdWindow;
        adWindow.adsbygoogle ??= [];
        adWindow.adsbygoogle.requestNonPersonalizedAds = 1;
        adWindow.adsbygoogle.push({});
      } catch {
        setUnavailable(true);
      }
    }

    return () => observer.disconnect();
  }, [active]);

  if (!enabled || isPremium) return null;

  return (
    <aside className={styles.banner} aria-label={copy.title}>
      <div className={styles.controls}>
        <div>
          <p className={styles.title}>{copy.title}</p>
          <p className={styles.detail}>{copy.details}</p>
        </div>
        <button type="button" onClick={() => {
          setUnavailable(false);
          setRequested(!requested);
        }}>
          {requested ? copy.hide : copy.show}
        </button>
      </div>
      {active && (
        <>
          <div className={styles.slot} hidden={unavailable}>
            <ins
              ref={ad}
              className="adsbygoogle"
              style={{ display: "block" }}
              data-ad-client={client}
              data-ad-slot={slot}
              data-ad-format="auto"
              data-full-width-responsive="true"
              data-tag-for-age-treatment="1"
            />
          </div>
          <Script
            id="tabrikuz-adsense"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`}
            strategy="afterInteractive"
            crossOrigin="anonymous"
            onError={() => setUnavailable(true)}
          />
        </>
      )}
      {active && unavailable && <p className={styles.detail} role="status">{copy.unavailable}</p>}
    </aside>
  );
}
