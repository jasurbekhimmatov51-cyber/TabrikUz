"use client";

import { Totals } from "./festive";
import { YearCard } from "./year-card";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  Cake, ChevronDown, CircleUserRound, Crown, Gamepad2, Gift, Globe2, Heart, ImageDown,
  LayoutGrid, Menu, PartyPopper, PenLine, Search, Send, Sparkles, X,
} from "lucide-react";
import { categories, languagePath, locales, templates, ui, type Locale, type Template } from "@/lib/catalog";
import { readSharedGreeting, type SharedGreeting } from "./studio";
import { Advertisement } from "./advertisement";
import type { SavedGreeting } from "./account-dashboard";
import HeroParticles from "./hero-particles";
import { telegramMiniAppUrl, telegramPremiumContactUrl } from "./telegram-bridge";

const Studio = dynamic(() => import("./studio"), { ssr: false });
const AuthDialog = dynamic(() => import("./auth-dialog"), { ssr: false });
const AccountDashboard = dynamic(() => import("./account-dashboard"), { ssr: false });
const PremiumDialog = dynamic(() => import("./premium").then((module) => module.PremiumDialog), { ssr: false });
const PartyExperience = dynamic(() => import("./party-experiences").then((module) => module.PartyExperience), { ssr: false });
const PartyActivity = dynamic(() => import("./party-experiences").then((module) => module.PartyActivity), { ssr: false });

type Status = { google: boolean; passwordAuth: boolean; passwordSignup: boolean; supabase: boolean; billing: boolean; telegramSupport: boolean; telegramLogin: boolean; ai: "template" | "gemini" | "openai" };
type Account = { user: { id: string; name: string | null; email: string | null } | null; premium: boolean; admin: boolean };
type PublicSiteSettings = { premiumPriceUzs: number; bannerEnabled: boolean; bannerText: string };
type StudioState = { template: Template; initial?: SharedGreeting; readonly?: boolean; savedCardId?: string };
const categoryIcon = { all: LayoutGrid, birthday: Cake, wedding: Heart, holiday: PartyPopper, gratitude: Gift };
const languageNames = { uz: "O‘zbekcha", ru: "Русский", en: "English" };
const partyText = {
  uz: { heading: "Bayramni jonlantiring", cake: "Virtual tort", game: "Mini-o‘yin", cakeCopy: "Tilak tilang va shamlarni puflang.", gameCopy: "Iloji boricha ko‘p yulduz tuting.", action: "Sinab ko‘rish", telegram: "Telegramda ochish" },
  ru: { heading: "Оживите праздник", cake: "Виртуальный торт", game: "Мини-игра", cakeCopy: "Загадайте желание и задуйте свечи.", gameCopy: "Поймайте как можно больше звёзд.", action: "Попробовать", telegram: "Открыть в Telegram" },
  en: { heading: "Make it a celebration", cake: "Virtual cake", game: "Mini-game", cakeCopy: "Make a wish and blow out the candles.", gameCopy: "Catch as many stars as you can.", action: "Try it", telegram: "Open in Telegram" },
} as const;

export default function Home({ locale }: { locale: Locale }) {
  const t = ui[locale];
  const p = partyText[locale];
  const [category, setCategory] = useState<(typeof categories)[number]["id"]>("all");
  const [visible, setVisible] = useState(6);
  const [pick,setPick]=useState(0)
  const [freeOnly,setFreeOnly]=useState(false)
  const [search, setSearch] = useState("");
  const [designs, setDesigns] = useState<Template[]>(templates);
  const [siteBanner, setSiteBanner] = useState("");
  const [premiumPriceUzs, setPremiumPriceUzs] = useState(10000);
  const [studio, setStudio] = useState<StudioState | null>(null);
  useEffect(() => {
    const params = new URLSearchParams(location.hash.slice(1));
    if (!params.has("reply")) return;
    const template = designs.find(t => t.id === params.get("reply") && !t.premium) ?? designs.find(t => !t.premium);
    if (!template) return;
    setStudio({template,initial:{templateId:template.id,recipient:(params.get("to") || "").slice(0,70),
      sender:(params.get("from") || "").slice(0,70),message:""}});
    history.replaceState(history.state,"",location.pathname + location.search);
  },[designs]);
  const [premium, setPremium] = useState(false);
  const [dialog, setDialog] = useState<"account" | null>(null);
  const [party, setParty] = useState<"cake" | "game" | null>(null);
  const [menu, setMenu] = useState(false);
  const [language, setLanguage] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [banner, setBanner] = useState<"success" | "cancel" | "error" | "unavailable" | null>(null);
  const hero = useRef<HTMLElement>(null);
  const langMenu = useRef<HTMLDivElement>(null);
  const highlights=designs.filter((t,i,all)=>!t.premium&&all.findIndex(v=>!v.premium&&v.category===t.category)===i).slice(0,5)
  const featured=highlights[pick]??highlights[0]??designs[0]
  const listed = (category === "all" ? designs : designs.filter((item) => item.category === category))
    .filter(item=>!freeOnly||!item.premium)
    .filter((item) => !search.trim() || `${item.title[locale]} ${item.subtitle[locale]}`.toLocaleLowerCase(locale).includes(search.trim().toLocaleLowerCase(locale)));
  const miniApp = telegramMiniAppUrl();
  const premiumTelegramContact = status?.telegramSupport ? telegramPremiumContactUrl(locale) : null;
  const pathname = languagePath(locale);

  const refreshAccount = useCallback(async (signal?: AbortSignal) => {
    const response = await fetch("/api/account", { signal, cache: "no-store" });
    if (!response.ok) throw new Error("Account could not be loaded.");
    const data: Account = await response.json();
    if (!signal?.aborted) setAccount(data);
    return data;
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    const loadShared = () => {
      const initial = readSharedGreeting(window.location.hash);
      if (initial) {
        const template = templates.find((item) => item.id === initial.templateId);
        if (template) setStudio({ template, initial, readonly: true });
      }
    };
    loadShared();
    window.addEventListener("hashchange", loadShared);
    const query = new URLSearchParams(window.location.search);
    const payment = query.get("payment");
    const auth = query.get("auth");
    if (payment === "success" || payment === "cancel") setBanner(payment);
    else if (auth === "unavailable" || auth === "error") setBanner(auth);

    const controller = new AbortController();
    const options = { signal: controller.signal };
    void fetch("/api/templates", options).then((res) => res.ok ? res.json() : null)
      .then((data) => { if (Array.isArray(data?.templates)) setDesigns(data.templates); }).catch(() => undefined);
    void fetch("/api/site-settings", options).then((res) => res.ok ? res.json() : null)
      .then((data: PublicSiteSettings | null) => { setSiteBanner(data?.bannerEnabled && typeof data.bannerText === "string" ? data.bannerText : ""); if (Number.isInteger(data?.premiumPriceUzs)) setPremiumPriceUzs(data!.premiumPriceUzs); }).catch(() => undefined);
    const refreshTelegramSession = () => { void refreshAccount(controller.signal).catch(() => null); };
    window.addEventListener("tabrikuz:telegram-authenticated", refreshTelegramSession);
    void fetch("/api/status", options).then((res) => res.ok ? res.json() : null).then(setStatus).catch(() => undefined);
    const refreshSession = () => refreshAccount(controller.signal).catch(() => null);
    void refreshSession().then((data) => {
      if (data?.user && auth === "confirmed" && !controller.signal.aborted) {
        setDialog("account");
        query.delete("auth");
        const search = query.toString();
        window.history.replaceState(null, "", window.location.pathname + (search ? `?${search}` : "") + window.location.hash);
      }
    });
    const refresh = payment === "success" ? window.setInterval(() => void refreshSession(), 4_000) : undefined;
    const clearRefresh = refresh ? window.setTimeout(() => window.clearInterval(refresh), 60_000) : undefined;
    void fetch("/api/analytics", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "page_view", locale }), keepalive: true,
    }).catch(() => undefined);

    return () => {
      controller.abort();
      window.removeEventListener("tabrikuz:telegram-authenticated", refreshTelegramSession);
      window.removeEventListener("hashchange", loadShared);
      if (refresh) window.clearInterval(refresh);
      if (clearRefresh) window.clearTimeout(clearRefresh);
    };
  }, [locale, refreshAccount]);

  useEffect(() => {
    const showShared = () => {
      const shared = readSharedGreeting(window.location.hash);
      const template = shared && designs.find((item) => item.id === shared.templateId);
      if (shared && template) setStudio({ template, initial: shared, readonly: true });
    };
    showShared();
    window.addEventListener("hashchange", showShared);
    return () => window.removeEventListener("hashchange", showShared);
  }, [designs]);

  useEffect(() => {
    if (!language) return;
    const outside = (event: PointerEvent) => {
      if (!langMenu.current?.contains(event.target as Node)) setLanguage(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLanguage(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [language]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    let context: { revert: () => void } | undefined;
    void import("gsap").then(({ gsap }) => {
      if (cancelled || !hero.current) return;
      context = gsap.context(() => {
        gsap.fromTo("[data-reveal]", { y: 20, opacity: 0.42 }, {
          y: 0, opacity: 1, stagger: 0.095, duration: 0.77, ease: "power3.out", clearProps: "transform,opacity",
        });
      }, hero);
    });
    return () => { cancelled = true; context?.revert(); };
  }, []);

  function choose(template: Template) {
    if (template.premium && !account?.premium) {
      setPremium(true);
      return;
    }
    setStudio({ template });
  }

  function dismissStudio() {
    if (studio?.readonly && window.location.hash.startsWith("#tabrik=")) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    setStudio(null);
  }

  function signIn() {
    setPremium(false);
    setDialog("account");
  }

  function openSaved(item: SavedGreeting) {
    const template = designs.find((design) => design.id === item.template_id);
    if (!template) return;
    setDialog(null);
    setStudio({
      template,
      savedCardId: item.id,
      initial: { templateId: template.id, recipient: item.recipient ?? "", message: item.message, sender: item.sender ?? "" },
    });
  }

  function startGreeting() {
    setDialog(null);
    if (studio && !studio.readonly) return;
    const firstFree = designs.find((template) => !template.premium);
    if (firstFree) choose(firstFree);
  }

  return (
    <>
      {siteBanner && <div className="bg-violet-800 px-4 py-2 text-center text-sm font-semibold text-white">{siteBanner}</div>}
      <header className="site-header">
        <div className="shell header-inner">
          <Link className="brand" href={pathname} aria-label={t.brand}>
            <span className="brand-symbol"><Gift size={22} strokeWidth={1.7} /></span><span>Tabrik<span>Uz</span></span>
          </Link>
          <nav id="site-menu" className={menu ? "site-nav is-open" : "site-nav"} aria-label={t.home}>
            <Link className="nav-home" href={pathname} onClick={() => setMenu(false)}>{t.home}</Link>
            <a href="#shablonlar" onClick={() => setMenu(false)}>{t.designs}</a>
            <a href="#qanday" onClick={() => setMenu(false)}>{t.how}</a>
            <button type="button" className="nav-premium" onClick={() => { setMenu(false); setPremium(true); }}><Crown size={15} />{t.premium}</button>
          </nav>
          <div className="header-actions">
            <div className="language-menu" ref={langMenu}>
              <button type="button" className="language-button" aria-label={languageNames[locale]} aria-expanded={language} onClick={() => setLanguage(!language)}>
                <Globe2 size={17} /><span>{locale.toUpperCase()}</span><ChevronDown size={13} />
              </button>
              {language && (
                <div className="language-options">
                  {locales.map((value) => <Link key={value} href={languagePath(value)} hrefLang={value} lang={value} aria-current={value === locale ? "page" : undefined} onClick={() => setLanguage(false)}>{languageNames[value]}</Link>)}
                </div>
              )}
            </div>
            <button className="login-button" type="button" onClick={signIn}>
              <CircleUserRound size={17} /> <span>{account?.user ? t.account : t.signIn}</span>
            </button>
            <button type="button" className="menu-button icon-button" aria-controls="site-menu" aria-expanded={menu} aria-label={menu ? t.closeMenu : t.openMenu} onClick={() => setMenu(!menu)}>
              {menu ? <X size={23} /> : <Menu size={23} />}
            </button>
          </div>
        </div>
      </header>

      {banner && <div className="shell notice" role="status">
        <span>{banner === "unavailable" ? t.accountOff : banner === "error" ? t.authError : banner === "cancel" ? t.paymentCancel : account?.premium ? t.paymentActive : t.paymentSuccess}</span>
        <button type="button" className="icon-button" aria-label={t.closeMenu} onClick={() => { setBanner(null); window.history.replaceState(null, "", pathname + window.location.hash); }}><X size={18} /></button>
      </div>}

      <main>
        <section className="hero" ref={hero} aria-labelledby="hero-heading">
          <div className="hero-art" aria-hidden="true">
            <Image src={featured?.image??"/art/gift.webp"} alt="" fill preload sizes="(max-width: 700px) 100vw, 930px" />
          </div>
          <HeroParticles />
          <div className="shell hero-inner">
            <div className="hero-content">
              <div className="hero-label" data-reveal><Sparkles size={15} /> {locale==="uz"?"TABRIKUZ  /  VIDEO STUDIYA":t.heroLabel}</div>
              <h1 id="hero-heading" data-reveal>{locale==="uz"?"Bir tilak.":t.heroLine1}<br /><em>{locale==="uz"?"Bir film.":t.heroLine2}</em></h1>
              <p className="hero-description" data-reveal>{locale==="uz"?"Shablonni tanlang, tilagingizni yozing va ovozingizni qo‘shing. Tayyor videoni Telegram’da ulashing.":t.heroDescription}</p>
              <div className="hero-actions" data-reveal>
                <button type="button" className="button button-gold" disabled={!featured} onClick={() => featured&&choose(featured)}><span aria-hidden="true">▶</span>{locale==="uz"?"Video yaratish":t.create}</button>
                <a className="button button-outline" href="#shablonlar"><LayoutGrid size={17} />{t.viewDesigns}</a>
              </div>
              <div className="filmstrip" aria-label={t.designs}>
                {highlights.map((item,i)=><button key={item.id} type="button" aria-pressed={item===featured} title={item.title[locale]} onClick={()=>setPick(i)}>
                  <Image src={item.image} alt={item.title[locale]} fill sizes="86px" />
                </button>)}
              </div>
              <p className="featured-caption">{featured?.title[locale]} <span>· 10 / 20 / 30 s</span></p>
              <div className="hero-formats" data-reveal>
                <span><ImageDown size={16} />{t.downloadMedia}</span><span aria-hidden="true" className="format-dot" />
                <span><Send size={15} />{t.shareTelegram}</span>
              </div>
              <div className="hero-collection-stat" data-reveal><span>{designs.length}</span><span>{t.results}</span><i aria-hidden="true" /></div>
            </div>
          </div>
        </section>

        <div className="shell year-shortcut"><YearCard /></div>
        <section className="collection shell" id="shablonlar" aria-labelledby="collection-heading">
          <div className="section-heading">
            <div className="section-label"><span />{t.collectionLabel}<span /></div>
            <h2 id="collection-heading">{t.collection}</h2>
            <p>{t.collectionDescription}</p>
          </div>
          <div className="category-bar" role="group" aria-label={t.designs}>
            {categories.map(({ id, label }) => {
              const Icon = categoryIcon[id];
              return <button type="button" key={id} className={category === id ? "category active" : "category"} aria-pressed={category === id} onClick={() => { setCategory(id); setVisible(6); }}><Icon size={16} />{label[locale]}</button>;
            })}
          </div>
          <div className="collection-tools">
            <button className={freeOnly?"category active":"category"} aria-pressed={freeOnly} onClick={()=>{setFreeOnly(!freeOnly);setVisible(6)}} type="button">{freeOnly?"✓ ":""}{t.free}</button>
            <label className="template-search">
              <Search size={17} aria-hidden="true" />
              <span className="sr-only">{t.searchLabel}</span>
              <input type="search" value={search} placeholder={t.searchPlaceholder} onChange={(event) => { setSearch(event.target.value); setVisible(6); }} />
              <span className="template-result-count" aria-live="polite">{listed.length} {t.results}</span>
            </label>
          </div>
          <div className="template-grid" id="template-grid">
            {listed.slice(0, visible).map((template) => (
              <article className="template" key={template.id} data-frame={template.frame} style={template.palette ? { "--template-accent": template.palette } as CSSProperties : undefined}>
                <button className="template-media" type="button" onClick={() => choose(template)} aria-label={`${t.useDesign}: ${template.title[locale]}`}>
                  <Image src={template.image} alt="" fill sizes="(max-width: 600px) 100vw, (max-width: 900px) 48vw, 370px" loading="lazy" />
                  <span className="template-frame" aria-hidden="true" />
                  <span className={template.premium ? "template-price is-premium" : "template-price"}>{template.premium && <Crown size={13} />}{template.premium ? t.premium : t.free}</span>
                </button>
                <div className="template-body">
                  <div><h3>{template.title[locale]}</h3><p>{template.subtitle[locale]}</p></div>
                  <button type="button" className="template-action" onClick={() => choose(template)} aria-label={`${t.useDesign}: ${template.title[locale]}`}><span aria-hidden="true">▶</span></button>
                </div>
              </article>
            ))}
          </div>
          {listed.length === 0 && <p className="template-empty" role="status">{t.noResults}</p>}
          {listed.length > 6 && (
            <div className="more-designs">
              <button className="button button-outline" type="button" aria-controls="template-grid" aria-expanded={visible > 6} onClick={() => setVisible(visible > 6 ? 6 : listed.length)}>
                <LayoutGrid size={17} />{visible > 6 ? t.fewer : `${t.all} (${listed.length})`}
              </button>
            </div>
          )}
        </section>

        <div className="shell"><Advertisement locale={locale} isPremium={Boolean(account?.premium)} /></div>

        <section className="shell party-section" aria-labelledby="party-heading">
          <div className="section-heading"><h2 id="party-heading">{p.heading}</h2></div>
          <div className="party-grid">
            {([{ id: "cake", Icon: Cake, title: p.cake, copy: p.cakeCopy }, { id: "game", Icon: Gamepad2, title: p.game, copy: p.gameCopy }] as const).map(({ id, Icon, title, copy }) => (
              <article className="party-card" key={id}>
                <div className="party-icon"><Icon size={31} strokeWidth={1.45} /></div>
                <div><h3>{title}</h3><p>{copy}</p></div>
                <button type="button" className="button button-outline" onClick={() => setParty(id)} aria-label={`${p.action}: ${title}`}>{p.action}</button>
              </article>
            ))}
          </div>
        </section>

        <section className="shell steps-section" id="qanday" aria-labelledby="steps-heading">
          <div className="section-heading"><h2 id="steps-heading">{t.stepsTitle}</h2></div>
          <div className="steps-grid">
            {[
              { Icon: LayoutGrid, title: t.choose, description: t.chooseDescription },
              { Icon: PenLine, title: t.personalize, description: t.personalizeDescription },
              { Icon: Send, title: t.send, description: t.sendDescription },
            ].map(({ Icon, title, description }) => (
              <article className="step" key={title}><span><Icon size={21} /></span><h3>{title}</h3><p>{description}</p></article>
            ))}
          </div>
          <button type="button" className="button button-gold" disabled={!featured} onClick={() => featured&&choose(featured)}><Sparkles size={18} />{t.create}</button>
        </section>
      </main>

      <div className="shell"><Totals /></div>
      <footer className="site-footer">
        <div className="shell footer-inner">
          <Link className="brand" href={pathname}><span className="brand-symbol"><Gift size={20} /></span><span>Tabrik<span>Uz</span></span></Link>
          <div className="footer-links">
            {locale === "uz" && <>
              <Link href="/bayramlar/yangi-yil">Yangi yil tabriklari</Link>
              <Link href="/bayramlar/navroz">Navro‘z tabriklari</Link>
              <Link href="/bayramlar/hayit">Hayit tabriklari</Link>
              <Link href="/bayramlar/tugilgan-kun">Tug‘ilgan kun tabriklari</Link>
              <Link href="/bayramlar/toy">To‘y tabriklari</Link>
            </>}
            {miniApp && <a href={miniApp} target="_blank" rel="noreferrer">{p.telegram}</a>}
            <Link href={locale === "uz" ? "/privacy" : `/privacy?lang=${locale}`}>{t.terms}</Link>
            {account?.admin && <a href={`/admin?lang=${locale}`}>{t.admin}</a>}
          </div>
          <small>© {new Date().getUTCFullYear()} TabrikUz</small>
        </div>
      </footer>

      {studio && <Studio key={studio.savedCardId ?? studio.template.id + (studio.initial?.message ?? "")} {...studio} locale={locale} onClose={dismissStudio} onUpgrade={() => { dismissStudio(); setPremium(true); }} onSignIn={signIn} canUsePremium={Boolean(account?.premium)} signedIn={Boolean(account?.user)}>
        {studio.readonly && studio.initial?.activity && <PartyActivity mode={studio.initial.activity} locale={locale} />}
      </Studio>}

      {premium && <PremiumDialog locale={locale} premiumPriceUzs={premiumPriceUzs} onClose={() => setPremium(false)} isPremium={Boolean(account?.premium)} canCheckout={status?.billing} isSignedIn={Boolean(account?.user)} onSignIn={signIn} telegramContactUrl={premiumTelegramContact} />}
      {party && <PartyExperience locale={locale} mode={party} onClose={() => setParty(null)} />}

      {dialog === "account" && (account?.user
        ? <AccountDashboard locale={locale} user={account.user} admin={account.admin} premium={account.premium}
            onClose={() => setDialog(null)} onOpenCard={openSaved} onCreate={startGreeting} />
        : <AuthDialog locale={locale} googleEnabled={status?.google === true} telegramEnabled={status?.telegramLogin === true} passwordEnabled={status?.passwordAuth === true}
            signupEnabled={status?.passwordSignup === true} onClose={() => setDialog(null)} onGuestCreate={startGreeting}
            onAuthenticated={async () => {
              const data = await refreshAccount();
              if (!data.user) throw new Error("Session could not be loaded.");
              setDialog("account");
            }} />
      )}
    </>
  );
}
