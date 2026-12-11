"use client";

import Script from "next/script";
import { useEffect, useState } from "react";

type TelegramWebApp = {
  initData: string;
  platform: string;
  colorScheme: "light" | "dark";
  ready(): void;
  expand(): void;
  openTelegramLink(url: string): void;
  onEvent(event: "themeChanged", callback: () => void): void;
  offEvent(event: "themeChanged", callback: () => void): void;
};

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

function getMiniApp() {
  if (typeof window === "undefined") return undefined;
  const app = window.Telegram?.WebApp;
  if (app?.initData || (app?.platform && app.platform !== "unknown")) return app;
  return undefined;
}

function hasLaunchContext() {
  const launchParameter = /(?:^[#?]|&)tgWebApp(?:Data|Platform|Version|ThemeParams)=/;
  if (launchParameter.test(window.location.hash) || launchParameter.test(window.location.search)) {
    return true;
  }
  try {
    return sessionStorage.getItem("tabrikuz:telegram") === "1";
  } catch {
    return false;
  }
}

export function isTelegramMiniApp() {
  return typeof window !== "undefined" && Boolean(getMiniApp() || hasLaunchContext());
}

export function telegramShareUrl(url: string, text = "") {
  const share = new URL("https://t.me/share/url");
  share.searchParams.set("url", url);
  if (text) share.searchParams.set("text", text);
  return share.href;
}

export function openTelegramShare(url: string, text = "") {
  const share = telegramShareUrl(url, text);
  const app = getMiniApp();
  if (app && typeof app.openTelegramLink === "function") {
    app.openTelegramLink(share);
    return;
  }
  window.open(share, "_blank", "noopener,noreferrer");
}

export function telegramMiniAppUrl() {
  const username = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME?.replace(/^@/, "");
  return username && /^[a-z0-9_]{5,32}$/i.test(username)
    ? `https://t.me/${username}?startapp`
    : null;
}

export function telegramPremiumContactUrl(locale: "uz" | "ru" | "en") {
  const username = process.env.NEXT_PUBLIC_PREMIUM_TELEGRAM_USERNAME?.trim().replace(/^@/, "");
  if (!username || !/^[a-z0-9_]{5,32}$/i.test(username)) return null;
  return `https://t.me/${username}?start=premium_${locale}`;
}

export function TelegramBridge() {
  const [loadSdk, setLoadSdk] = useState(false);
  const [app, setApp] = useState<TelegramWebApp>();

  useEffect(() => {
    const existingApp = getMiniApp();
    if (existingApp) setApp(existingApp);
    else if (hasLaunchContext()) setLoadSdk(true);
  }, []);

  useEffect(() => {
    if (!app) return;

    const page = document.documentElement;
    const controller = new AbortController();
    const setTheme = () => {
      page.dataset.telegramTheme = app.colorScheme;
    };

    page.dataset.telegram = "active";
    try {
      sessionStorage.setItem("tabrikuz:telegram", "1");
    } catch {
      // Some embedded browsers disable session storage.
    }
    setTheme();
    app.ready();
    app.expand();
    app.onEvent("themeChanged", setTheme);

    if (app.initData) {
      void fetch("/api/telegram/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData: app.initData }),
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) return;
          const result = await response.json();
          if (result.ok === true && !controller.signal.aborted) {
            page.dataset.telegram = "verified";
            window.dispatchEvent(new Event("tabrikuz:telegram-authenticated"));
          }
        })
        .catch(() => {
          // The Mini App remains available when the bot verification service is unavailable.
        });
    }

    return () => {
      controller.abort();
      app.offEvent("themeChanged", setTheme);
      delete page.dataset.telegram;
      delete page.dataset.telegramTheme;
    };
  }, [app]);

  if (!loadSdk) return null;
  return <Script src="https://telegram.org/js/telegram-web-app.js?65" onReady={() => setApp(getMiniApp())} />;
}
