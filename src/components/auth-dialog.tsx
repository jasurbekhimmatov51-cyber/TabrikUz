"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { CircleCheck, Eye, EyeOff, Gift, LockKeyhole, Mail, Sparkles, X } from "lucide-react";
import { languagePath, type Locale } from "@/lib/catalog";
import styles from "./auth-dialog.module.css";

type AuthDialogProps = {
  locale: Locale;
  googleEnabled?: boolean;
  telegramEnabled?: boolean;
  passwordEnabled?: boolean;
  signupEnabled?: boolean;
  next?: string;
  onClose: () => void;
  onAuthenticated: () => void | Promise<void>;
  onGuestCreate?: () => void;
};

type Mode = "login" | "signup";
type AuthResponse = { ok?: boolean; error?: string };

const words = {
  uz: {
    close: "Yopish",
    method: "Hisob amali",
    login: "Kirish",
    signup: "Ro‘yxatdan o‘tish",
    loginTitle: "Hisobga kirish",
    signupTitle: "Hisob yaratish",
    description: "Tabriklaringizni saqlang va istalgan qurilmadan oching.",
    email: "Elektron pochta",
    emailPlaceholder: "ism@misol.uz",
    password: "Parol",
    passwordHint: "Kamida 8 ta belgidan foydalaning.",
    show: "Parolni ko‘rsatish",
    hide: "Parolni yashirish",
    submitLogin: "Hisobga kirish",
    submitSignup: "Hisob yaratish",
    waiting: "Bajarilmoqda…",
    or: "yoki",
    google: "Google orqali davom etish",
    telegramError: "Telegram orqali kirish amalga oshmadi. Qayta urinib ko‘ring.",
    googleUnavailable: "Google orqali kirish hali sozlanmagan.",
    passwordUnavailable: "Elektron pochta orqali kirish hali sozlanmagan.",
    signupUnavailable: "Elektron pochta orqali ro‘yxatdan o‘tish hali sozlanmagan.",
    checking: "Kirish usullari tekshirilmoqda…",
    guest: "Hisobsiz tabrik yaratish",
    invalidEmail: "To‘g‘ri elektron pochta manzilini kiriting.",
    missingPassword: "Parolingizni kiriting.",
    shortPassword: "Parol uchun kamida 8 ta belgi kiriting.",
    longPassword: "Parolingiz uzunlik chegarasidan oshdi. Qisqaroq parol kiriting.",
    invalidInput: "Elektron pochta manzili va parolni tekshiring.",
    invalidCredentials: "Elektron pochta manzili yoki parol xato.",
    confirmationRequired: "Avval pochtangizga yuborilgan havola orqali manzilingizni tasdiqlang.",
    rateLimited: "Urinishlar soni chegarasiga yetdingiz. Birozdan keyin qayta urinib ko‘ring.",
    failed: "So‘rovni bajarib bo‘lmadi. Yana urinib ko‘ring.",
    sessionFailed: "Hisob ma’lumotlarini yuklab bo‘lmadi. Sahifani yangilab ko‘ring.",
    confirmTitle: "Pochtangizni tekshiring",
    confirmMessage: "Tasdiqlash talab qilinsa, xatdagi havolani oching. Keyin hisobingizga kiring.",
    continueLogin: "Kirishga o‘tish",
  },
  ru: {
    close: "Закрыть",
    method: "Действие с аккаунтом",
    login: "Войти",
    signup: "Регистрация",
    loginTitle: "Вход в аккаунт",
    signupTitle: "Создать аккаунт",
    description: "Сохраняйте поздравления и открывайте их на любом устройстве.",
    email: "Электронная почта",
    emailPlaceholder: "имя@example.com",
    password: "Пароль",
    passwordHint: "Используйте не менее 8 символов.",
    show: "Показать пароль",
    hide: "Скрыть пароль",
    submitLogin: "Войти в аккаунт",
    submitSignup: "Создать аккаунт",
    waiting: "Подождите…",
    or: "или",
    google: "Продолжить с Google",
    telegramError: "Не удалось войти через Telegram. Попробуйте ещё раз.",
    googleUnavailable: "Вход через Google пока не настроен.",
    passwordUnavailable: "Вход по электронной почте пока не настроен.",
    signupUnavailable: "Регистрация по электронной почте пока не настроена.",
    checking: "Проверяем способы входа…",
    guest: "Создать открытку без аккаунта",
    invalidEmail: "Введите корректный адрес электронной почты.",
    missingPassword: "Введите пароль.",
    shortPassword: "Введите пароль длиной не менее 8 символов.",
    longPassword: "Пароль превышает допустимую длину. Введите пароль покороче.",
    invalidInput: "Проверьте адрес электронной почты и пароль.",
    invalidCredentials: "Неверный адрес электронной почты или пароль.",
    confirmationRequired: "Сначала подтвердите адрес по ссылке из письма.",
    rateLimited: "Слишком много попыток. Попробуйте немного позже.",
    failed: "Запрос не выполнен. Попробуйте ещё раз.",
    sessionFailed: "Не удалось загрузить данные аккаунта. Обновите страницу.",
    confirmTitle: "Проверьте почту",
    confirmMessage: "Если требуется подтверждение, откройте ссылку из письма. Затем войдите в аккаунт.",
    continueLogin: "Перейти ко входу",
  },
  en: {
    close: "Close",
    method: "Account action",
    login: "Sign in",
    signup: "Sign up",
    loginTitle: "Sign in to your account",
    signupTitle: "Create an account",
    description: "Save your greetings and open them on any device.",
    email: "Email address",
    emailPlaceholder: "name@example.com",
    password: "Password",
    passwordHint: "Use at least 8 characters.",
    show: "Show password",
    hide: "Hide password",
    submitLogin: "Sign in",
    submitSignup: "Create account",
    waiting: "Please wait…",
    or: "or",
    google: "Continue with Google",
    telegramError: "Telegram sign-in failed. Please try again.",
    googleUnavailable: "Google sign-in is not configured yet.",
    passwordUnavailable: "Email sign-in is not configured yet.",
    signupUnavailable: "Email sign-up is not configured yet.",
    checking: "Checking sign-in options…",
    guest: "Create a greeting as a guest",
    invalidEmail: "Enter a valid email address.",
    missingPassword: "Enter your password.",
    shortPassword: "Use at least 8 characters for your password.",
    longPassword: "Your password is over the length limit. Enter a shorter password.",
    invalidInput: "Check your email address and password.",
    invalidCredentials: "Your email address or password is incorrect.",
    confirmationRequired: "Confirm your address using the link in your email first.",
    rateLimited: "Too many attempts. Try again in a little while.",
    failed: "The request could not be completed. Try again.",
    sessionFailed: "Your account details could not be loaded. Try refreshing the page.",
    confirmTitle: "Check your email",
    confirmMessage: "If confirmation is required, open the link in your email. Then sign in to your account.",
    continueLogin: "Go to sign in",
  },
} as const;

declare global {
  interface Window {
    onTabrikUzTelegramAuth?: (user: Record<string, unknown>) => void;
  }
}

function TelegramLoginButton({ enabled, onAuthenticated, message }: { enabled?: boolean; onAuthenticated: () => void | Promise<void>; message: string }) {
  const mount = useRef<HTMLDivElement>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const username = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME?.replace(/^@/, "");
    if (!enabled || !username || !/^[a-z0-9_]{5,32}$/i.test(username) || !mount.current) return;
    let active = true;
    const script = document.createElement("script");
    script.src = "https://telegram.org/js/telegram-widget.js?22";
    script.async = true;
    script.dataset.telegramLogin = username;
    script.dataset.size = "large";
    script.dataset.userpic = "false";
    script.dataset.onauth = "onTabrikUzTelegramAuth(user)";
    window.onTabrikUzTelegramAuth = async (user) => {
      setError(false);
      try {
        const response = await fetch("/api/telegram/login", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(user), credentials: "same-origin", cache: "no-store",
        });
        if (!response.ok) throw new Error("Telegram sign-in failed");
        await onAuthenticated();
      } catch {
        if (active) setError(true);
      }
    };
    mount.current.replaceChildren(script);
    return () => {
      active = false;
      script.remove();
      delete window.onTabrikUzTelegramAuth;
    };
  }, [enabled, onAuthenticated]);

  if (!enabled) return null;
  return <div className={styles.telegramWrap}>
    <div ref={mount} className={styles.telegramWidget} aria-label="Telegram" />
    {error && <p className={styles.status} role="alert">{message}</p>}
  </div>;
}

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" focusable="false" aria-hidden="true">
      <path fill="#4285F4" d="M43.6 20.5H42v-.1H24v7.2h10.6a11.4 11.4 0 0 1-4.2 6.5l5.9 4.6c4-3.7 6.6-9 6.6-14.7 0-1.2-.1-2.4-.3-3.5z" />
      <path fill="#34A853" d="M24 44c5.4 0 9.9-1.8 13.2-5l-6.4-5a11.7 11.7 0 0 1-6.8 2.1c-5.2 0-9.6-3.5-11.2-8.2l-6.5 5A20 20 0 0 0 24 44z" />
      <path fill="#FBBC05" d="M12.8 27.9a12.2 12.2 0 0 1 0-7.8l-6.5-5a20 20 0 0 0 0 17.8l6.5-5z" />
      <path fill="#EA4335" d="M24 11.9c2.9 0 5.5 1 7.5 2.9l5.7-5.6A19.2 19.2 0 0 0 24 4 20 20 0 0 0 6.3 15.1l6.5 5c1.6-4.7 6-8.2 11.2-8.2z" />
    </svg>
  );
}

export default function AuthDialog({
  locale,
  googleEnabled,
  telegramEnabled,
  passwordEnabled,
  signupEnabled,
  next,
  onClose,
  onAuthenticated,
  onGuestCreate,
}: AuthDialogProps) {
  const t = words[locale];
  const uid = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const initialFocus = useRef<HTMLHeadingElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const loginTab = useRef<HTMLButtonElement>(null);
  const signupTab = useRef<HTMLButtonElement>(null);
  const request = useRef<AbortController | null>(null);
  const clickedBackdrop = useRef(false);
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState(false);
  const [error, setError] = useState<{ message: string; field?: "email" | "password" } | null>(null);
  const isSignup = mode === "signup";
  const formEnabled = isSignup ? signupEnabled : passwordEnabled;
  const unavailable = isSignup ? t.signupUnavailable : t.passwordUnavailable;
  const googleHref = `/auth/google?next=${encodeURIComponent(next ?? languagePath(locale))}`;
  const emailStatus = formEnabled === false ? unavailable : formEnabled === undefined ? t.checking : null;
  const googleStatus = googleEnabled === false ? t.googleUnavailable : null;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    initialFocus.current?.focus({ preventScroll: true });
    return () => {
      request.current?.abort();
      element.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  function selectMode(nextMode: Mode) {
    if (busy || mode === nextMode) return;
    setMode(nextMode);
    setPassword("");
    setVisible(false);
    setConfirmation(false);
    setError(null);
  }

  function navigateTabs(event: KeyboardEvent<HTMLButtonElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) || busy) return;
    event.preventDefault();
    const nextMode = event.key === "Home" ? "login" : event.key === "End" ? "signup" : isSignup ? "login" : "signup";
    selectMode(nextMode);
    if (nextMode === "login") loginTab.current?.focus();
    else signupTab.current?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!formEnabled || request.current || confirmation) return;

    const address = email.trim();
    if (!address || address.length > 254 || emailInput.current?.validity.typeMismatch) {
      setError({ message: t.invalidEmail, field: "email" });
      emailInput.current?.focus();
      return;
    }
    const bytes = new TextEncoder().encode(password).length;
    const maxBytes = isSignup ? 72 : 128;
    if (!bytes || (isSignup && Array.from(password).length < 8) || bytes > maxBytes) {
      setError({ message: !bytes ? t.missingPassword : bytes > maxBytes ? t.longPassword : t.shortPassword, field: "password" });
      passwordInput.current?.focus();
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: address, password }),
        cache: "no-store",
        signal: controller.signal,
      });
      const payload = (await response.json().catch(() => null)) as AuthResponse | null;
      if (controller.signal.aborted) return;

      if (response.ok && payload?.ok) {
        setPassword("");
        setVisible(false);
        if (isSignup) setConfirmation(true);
        else {
          try {
            await onAuthenticated();
          } catch {
            if (!controller.signal.aborted) setError({ message: t.sessionFailed });
          }
        }
        return;
      }

      const reason = payload?.error;
      const reasonMessages: Record<string, string> = {
        invalid_credentials: t.invalidCredentials,
        confirmation_required: t.confirmationRequired,
        invalid_input: t.invalidInput,
        rate_limited: t.rateLimited,
        auth_unavailable: unavailable,
        signup_unavailable: unavailable,
      };
      const fallback = response.status === 429 ? t.rateLimited : response.status === 503 ? unavailable : t.failed;
      setError({ message: reason && Object.hasOwn(reasonMessages, reason) ? reasonMessages[reason] : fallback });
    } catch {
      if (!controller.signal.aborted) setError({ message: t.failed });
    } finally {
      if (request.current === controller) {
        request.current = null;
        if (!controller.signal.aborted) setBusy(false);
      }
    }
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={`${uid}-title`}
      aria-describedby={`${uid}-description`}
      lang={locale}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onPointerDown={(event) => { clickedBackdrop.current = event.target === event.currentTarget; }}
      onClick={(event) => { if (clickedBackdrop.current && event.target === event.currentTarget) onClose(); }}
    >
      <div className={styles.stage}>
        <div className={styles.halo} aria-hidden="true">
          <span className={styles.haloGlow} />
          <span className={styles.haloLine} />
          <span className={styles.haloOrbit} />
        </div>
        <div className={styles.card}>
          <button className={styles.close} type="button" onClick={onClose} aria-label={t.close}>
            <X size={19} aria-hidden="true" />
          </button>
          <header className={styles.header}>
            <div className={styles.brand}><span><Gift size={20} aria-hidden="true" /></span><strong>Tabrik<em>Uz</em></strong></div>
            <h2 id={`${uid}-title`} ref={initialFocus} tabIndex={-1}>{isSignup ? t.signupTitle : t.loginTitle}</h2>
            <p id={`${uid}-description`}>{t.description}</p>
          </header>

          <div className={styles.tabs} role="tablist" aria-label={t.method}>
            <button
              ref={loginTab}
              id={`${uid}-login`}
              role="tab"
              type="button"
              aria-selected={!isSignup}
              aria-controls={`${uid}-panel`}
              tabIndex={isSignup ? -1 : 0}
              aria-disabled={busy || undefined}
              onClick={() => selectMode("login")}
              onKeyDown={navigateTabs}
            >{t.login}</button>
            <button
              ref={signupTab}
              id={`${uid}-signup`}
              role="tab"
              type="button"
              aria-selected={isSignup}
              aria-controls={`${uid}-panel`}
              tabIndex={isSignup ? 0 : -1}
              aria-disabled={busy || undefined}
              onClick={() => selectMode("signup")}
              onKeyDown={navigateTabs}
            >{t.signup}</button>
          </div>

          <div role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-${mode}`}>
            {confirmation ? (
              <div className={styles.confirmation}>
                <div role="status">
                  <CircleCheck size={22} aria-hidden="true" />
                  <strong>{t.confirmTitle}</strong>
                  <p>{t.confirmMessage}</p>
                </div>
                <button className={styles.primary} type="button" onClick={() => { selectMode("login"); loginTab.current?.focus(); }}>{t.continueLogin}</button>
              </div>
            ) : (
              <form className={styles.form} onSubmit={(event) => void submit(event)} noValidate>
                <div className={styles.field}>
                  <label htmlFor={`${uid}-email`}>{t.email}</label>
                  <div className={styles.input}>
                    <Mail size={18} aria-hidden="true" />
                    <input
                      ref={emailInput}
                      id={`${uid}-email`}
                      name="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      maxLength={254}
                      required
                      disabled={!formEnabled || busy}
                      value={email}
                      placeholder={t.emailPlaceholder}
                      aria-invalid={error?.field === "email" || undefined}
                      aria-describedby={error?.field === "email" ? `${uid}-error` : undefined}
                      onChange={(event) => { setEmail(event.target.value); setError(null); }}
                    />
                  </div>
                </div>
                <div className={styles.field}>
                  <label htmlFor={`${uid}-password`}>{t.password}</label>
                  <div className={styles.input}>
                    <LockKeyhole size={18} aria-hidden="true" />
                    <input
                      ref={passwordInput}
                      id={`${uid}-password`}
                      name="password"
                      type={visible ? "text" : "password"}
                      autoComplete={isSignup ? "new-password" : "current-password"}
                      maxLength={128}
                      required
                      disabled={!formEnabled || busy}
                      value={password}
                      aria-invalid={error?.field === "password" || undefined}
                      aria-describedby={error?.field === "password" ? `${uid}-error` : isSignup ? `${uid}-password-hint` : undefined}
                      onChange={(event) => { setPassword(event.target.value); setError(null); }}
                    />
                    <button
                      className={styles.reveal}
                      type="button"
                      disabled={!formEnabled || busy}
                      onClick={() => setVisible((shown) => !shown)}
                      aria-label={visible ? t.hide : t.show}
                      aria-controls={`${uid}-password`}
                    >{visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}</button>
                  </div>
                  {isSignup && <p className={styles.helper} id={`${uid}-password-hint`}>{t.passwordHint}</p>}
                </div>
                {error && <p id={`${uid}-error`} className={styles.error} role="alert">{error.message}</p>}
                <button className={styles.primary} type="submit" disabled={!formEnabled || busy}>
                  {busy ? t.waiting : isSignup ? t.submitSignup : t.submitLogin}
                </button>
                {emailStatus && <p className={styles.status} role="status">{emailStatus}</p>}
              </form>
            )}
          </div>

          <div className={styles.separator}><span>{t.or}</span></div>
          <div className={styles.alternatives}>
            <TelegramLoginButton enabled={telegramEnabled} message={t.telegramError} onAuthenticated={onAuthenticated} />
            {googleEnabled && !busy ? (
              <a className={styles.google} href={googleHref}><GoogleMark /><span>{t.google}</span></a>
            ) : (
              <button className={styles.google} type="button" disabled aria-describedby={googleStatus ? `${uid}-google-status` : undefined}>
                <GoogleMark /><span>{t.google}</span>
              </button>
            )}
            {googleStatus && <p className={styles.status} id={`${uid}-google-status`}>{googleStatus}</p>}
            {onGuestCreate && (
              <button type="button" className={styles.guest} onClick={() => { onClose(); onGuestCreate(); }}>
                <Sparkles size={16} aria-hidden="true" />{t.guest}
              </button>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
